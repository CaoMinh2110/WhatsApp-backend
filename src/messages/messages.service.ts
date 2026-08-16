import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { Conversation } from '../conversations/entities/conversation.entity';
import { ConversationMember } from '../conversations/entities/conversation-member.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { MarkSeenDto } from './dto/mark-seen.dto';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,
    @InjectRepository(ConversationMember)
    private readonly memberRepository: Repository<ConversationMember>,
  ) {}

  async create(dto: CreateMessageDto): Promise<Message> {
    if (!dto.content && !dto.mediaUrl) {
      throw new BadRequestException('Tin nhắn cần có content hoặc mediaUrl');
    }

    const conversation = await this.conversationRepository.findOne({
      where: { id: dto.conversationId },
    });
    if (!conversation) {
      throw new NotFoundException(
        `Conversation #${dto.conversationId} không tồn tại`,
      );
    }

    const message = this.messageRepository.create({
      conversationId: dto.conversationId,
      senderId: dto.senderId,
      content: dto.content,
      mediaUrl: dto.mediaUrl,
      mediaType: dto.mediaType,
    });
    const saved = await this.messageRepository.save(message);

    // --- cập nhật lastMessage denormalize trên Conversation ---
    const preview = saved.content
      ? saved.content
      : saved.mediaType === 'image'
        ? '[Hình ảnh]'
        : saved.mediaType === 'video'
          ? '[Video]'
          : saved.mediaType === 'audio'
            ? '[Âm thanh]'
            : '[Tệp đính kèm]';

    await this.conversationRepository.update(dto.conversationId, {
      lastMessageId: saved.id,
      lastMessagePreview: preview,
      lastMessageAt: saved.createdAt,
    });

    return saved;
  }

  // Lấy lịch sử tin nhắn, phân trang kiểu "load more" bằng beforeId (id tin cũ nhất đang có ở client)
  async findHistory(
    conversationId: number,
    limit = 30,
    beforeId?: number,
  ): Promise<Message[]> {
    const where: Record<string, unknown> = { conversationId };
    if (beforeId) {
      where.id = LessThan(beforeId);
    }

    const messages = await this.messageRepository.find({
      where,
      order: { id: 'DESC' },
      take: limit,
    });

    return messages.reverse(); // trả về theo thứ tự thời gian tăng dần (cũ -> mới)
  }

  async markSeen(dto: MarkSeenDto): Promise<ConversationMember> {
    const member = await this.memberRepository.findOne({
      where: { conversationId: dto.conversationId, userId: dto.userId },
    });
    if (!member) {
      throw new NotFoundException('User không thuộc conversation này');
    }

    let lastMessageId = dto.lastMessageId;
    if (!lastMessageId) {
      const latest = await this.messageRepository.findOne({
        where: { conversationId: dto.conversationId },
        order: { id: 'DESC' },
      });
      lastMessageId = latest?.id;
    }

    member.lastReadMessageId = lastMessageId ?? null;
    member.lastReadAt = new Date();
    return this.memberRepository.save(member);
  }
}
