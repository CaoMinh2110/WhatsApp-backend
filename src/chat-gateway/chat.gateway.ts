import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { MessagesService } from '../messages/messages.service';
import { ConversationsService } from '../conversations/conversations.service';
import { UsersService } from '../users/users.service';
import { DeviceTokensService } from '../device-tokens/device-tokens.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateMessageDto } from '../messages/dto/create-message.dto';
import { MarkSeenDto } from '../messages/dto/mark-seen.dto';
import { Message } from 'src/messages/entities/message.entity';

@WebSocketGateway({
  cors: { origin: '*' }, // tạm thời chưa cần bảo mật, mở hết origin
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly messagesService: MessagesService,
    private readonly conversationsService: ConversationsService,
    private readonly usersService: UsersService,
    private readonly deviceTokensService: DeviceTokensService,
    private readonly notificationsService: NotificationsService,
  ) {}

  handleConnection(client: Socket) {
    const userId = String(client.handshake.query.userId ?? 'unknown');
    this.logger.log(`Client connected: ${client.id}, userId=${userId}`);

    // Room riêng theo từng user -> dùng để check online/offline và bắn thông báo cá nhân
    if (userId) {
      client.join(this.userRoom(Number(userId)));
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  private conversationRoom(conversationId: number) {
    return `conversation_${conversationId}`;
  }

  private userRoom(userId: number) {
    return `user_${userId}`;
  }

  @SubscribeMessage('join_conversation')
  handleJoin(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(this.conversationRoom(data.conversationId));
    return {
      event: 'joined_conversation',
      data: { conversationId: data.conversationId },
    };
  }

  @SubscribeMessage('leave_conversation')
  handleLeave(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(this.conversationRoom(data.conversationId));
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(@MessageBody() dto: CreateMessageDto) {
    // 1. Lưu tin nhắn vào DB
    const message = await this.messagesService.create(dto);

    // 2. Lấy thông tin đoạn chat (bao gồm danh sách userId của các thành viên)
    // Lưu ý: Đảm bảo hàm này trả về array các thành viên (tùy theo logic DB của bạn)
    const conversation = await this.conversationsService.findOne(
      dto.conversationId,
    );

    if (conversation && conversation.members) {
      // 3. Bắn event 'new_message' vào Room cá nhân của TẤT CẢ thành viên
      conversation.members.forEach((member) => {
        const uRoom = this.userRoom(member.userId);
        this.server.to(uRoom).emit('new_message', message);
      });
    } else {
      // Fallback nếu không lấy được members
      const room = this.conversationRoom(dto.conversationId);
      this.server.to(room).emit('new_message', message);
    }

    // --- Push FCM cho thành viên không đang mở đúng đoạn chat này ---
    this.pushToOfflineMembers(dto).catch((err) =>
      this.logger.error('Lỗi khi push notification', err),
    );

    return message;
  }

  @SubscribeMessage('upload_files')
  async handleUploadFiles(
    @MessageBody()
    payload: {
      conversationId: number;
      senderId: number;
      files: { mediaUrl: string; mediaType: string }[];
    },
    @ConnectedSocket() client: Socket,
  ) {
    const { conversationId, senderId, files } = payload;

    if (!files?.length) {
      client.emit('upload_files_error', {
        message: 'Không có file nào được gửi',
      });
      return;
    }

    try {
      const savedMessages: Message[] = [];
      for (const file of files) {
        const saved = await this.messagesService.create({
          conversationId,
          senderId,
          mediaUrl: file.mediaUrl,
          mediaType: file.mediaType,
        });
        savedMessages.push(saved);
      }

      const conversation =
        await this.conversationsService.findOne(conversationId);

      if (conversation && conversation.members) {
        conversation.members.forEach((member) => {
          const uRoom = this.userRoom(member.userId);
          savedMessages.forEach((message) => {
            this.server.to(uRoom).emit('new_message', message);
          });
        });
      } else {
        const room = this.conversationRoom(conversationId);
        savedMessages.forEach((message) => {
          this.server.to(room).emit('new_message', message);
        });
      }

      this.pushFilesToOfflineMembers(
        conversation,
        conversationId,
        senderId,
        files.length,
      ).catch((err) =>
        this.logger.error('Lỗi khi push notification file', err),
      );

      client.emit('upload_files_success', {
        conversationId,
        messages: savedMessages,
      });
    } catch (error) {
      this.logger.error('handleUploadFiles error', error);
      client.emit('upload_files_error', { message: 'Upload files thất bại' });
    }
  }

  private async pushFilesToOfflineMembers(
    conversation: Awaited<ReturnType<ConversationsService['findOne']>>,
    conversationId: number,
    senderId: number,
    fileCount: number,
  ) {
    if (!conversation || !conversation.members) return;

    const room = this.conversationRoom(conversationId);
    const socketsInRoom = await this.server.in(room).fetchSockets();
    const userIdsViewingRoom = new Set(
      socketsInRoom.map((s) => String(s.handshake.query.userId)),
    );

    const sender = await this.usersService.findOne(senderId);
    const senderName =
      [sender.firstName, sender.lastName].filter(Boolean).join(' ').trim() ||
      sender.phone ||
      'Người dùng';
    const title = conversation.isGroup
      ? `${conversation.groupName}`
      : senderName;
    const body =
      fileCount > 1
        ? `${senderName} đã gửi ${fileCount} tệp`
        : `${senderName} đã gửi 1 tệp đính kèm`;

    for (const member of conversation.members) {
      if (member.userId === senderId) continue; // không push cho người gửi
      if (userIdsViewingRoom.has(String(member.userId))) continue; // đang xem trực tiếp rồi

      const tokens = await this.deviceTokensService.findTokensByUserId(
        member.userId,
      );
      if (tokens.length > 0) {
        await this.notificationsService.sendToTokens(tokens, title, body, {
          conversationId: String(conversationId),
        });
      }
    }
  }

  private async pushToOfflineMembers(dto: CreateMessageDto) {
    const conversation = await this.conversationsService.findOne(
      dto.conversationId,
    );
    const room = this.conversationRoom(dto.conversationId);

    // Lấy danh sách socket đang thực sự mở đúng room này
    const socketsInRoom = await this.server.in(room).fetchSockets();
    const userIdsViewingRoom = new Set(
      socketsInRoom.map((s) => String(s.handshake.query.userId)),
    );

    const sender = await this.usersService.findOne(dto.senderId);
    const senderName =
      [sender.firstName, sender.lastName].filter(Boolean).join(' ').trim() ||
      sender.phone ||
      'Người dùng';
    const title = conversation.isGroup
      ? `${conversation.groupName}`
      : senderName;
    const body = dto.content
      ? dto.content
      : dto.mediaType === 'image'
        ? `${senderName} đã gửi 1 hình ảnh`
        : `${senderName} đã gửi 1 tệp đính kèm`;

    for (const member of conversation.members) {
      if (member.userId === dto.senderId) continue; // không push cho người gửi
      if (userIdsViewingRoom.has(String(member.userId))) continue; // đang xem trực tiếp rồi

      const tokens = await this.deviceTokensService.findTokensByUserId(
        member.userId,
      );
      if (tokens.length > 0) {
        await this.notificationsService.sendToTokens(tokens, title, body, {
          conversationId: String(dto.conversationId),
          messageId: String(dto.conversationId),
        });
      }
    }
  }

  @SubscribeMessage('mark_seen')
  async handleMarkSeen(@MessageBody() dto: MarkSeenDto) {
    const member = await this.messagesService.markSeen(dto);

    this.server
      .to(this.conversationRoom(dto.conversationId))
      .emit('seen_update', {
        conversationId: dto.conversationId,
        userId: dto.userId,
        lastReadMessageId: member.lastReadMessageId,
      });

    return member;
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody()
    data: { conversationId: number; userId: number; isTyping: boolean },
    @ConnectedSocket() client: Socket,
  ) {
    client.to(this.conversationRoom(data.conversationId)).emit('typing', data);
  }
}
