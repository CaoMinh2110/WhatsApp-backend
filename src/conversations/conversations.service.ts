import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { ConversationMember } from './entities/conversation-member.entity';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { FindOrCreateOneToOneDto } from './dto/find-or-create-one-to-one.dto';
import { User, UserType } from '../users/entities/user.entity';
import { AddMemberDto } from './dto/add-member.dto';
import { UpdateGroupConversationDto } from './dto/update-conversation.dto';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,
    @InjectRepository(ConversationMember)
    private readonly memberRepository: Repository<ConversationMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateConversationDto): Promise<Conversation> {
    if (dto.isGroup && !dto.groupName) {
      throw new BadRequestException('Group chat cần có groupName');
    }

    const conversation = this.conversationRepository.create({
      isGroup: dto.isGroup,
      groupName: dto.isGroup ? dto.groupName : undefined,
      creatorId: dto.creatorId,
    });
    const saved = await this.conversationRepository.save(conversation);

    const inviteIds: number[] = [];
    if (dto.inviteToApp && dto.inviteToApp.length > 0) {
      for (const item of dto.inviteToApp) {
        const existingUser = await this.userRepository.findOne({
          where: { country: item.country, phone: item.phone },
        });
        if (existingUser) {
          inviteIds.push(existingUser.id);
          continue;
        }

        const newUser = this.userRepository.create({
          country: item.country,
          phone: item.phone,
          firstName: item.firstName,
          lastName: item.lastName,
          userType: UserType.GUEST,
        });
        const savedUser = await this.userRepository.save(newUser);
        inviteIds.push(savedUser.id);
      }
    }

    const allMemberIds = Array.from(
      new Set([dto.creatorId, ...dto.memberIds, ...inviteIds]),
    );

    const members = allMemberIds.map((userId) =>
      this.memberRepository.create({ conversationId: saved.id, userId }),
    );
    await this.memberRepository.save(members);

    return this.findOne(saved.id);
  }

  async update(
    id: number,
    dto: UpdateGroupConversationDto,
  ): Promise<Conversation> {
    const conversation = await this.findOne(id);

    if (!conversation) {
      throw new NotFoundException(`Cuộc trò chuyện #${id} không tồn tại`);
    }

    await this.conversationRepository.update(id, {
      ...(dto.groupName && { groupName: dto.groupName }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.mediaUrl !== undefined && { mediaUrl: dto.mediaUrl }),
    });

    return this.findOne(id);
  }

  async findOrCreateOneToOne(
    dto: FindOrCreateOneToOneDto,
  ): Promise<Conversation> {
    const existing = await this.conversationRepository
      .createQueryBuilder('c')
      .innerJoin('c.members', 'm1', 'm1.userId = :userAId', {
        userAId: dto.userAId,
      })
      .innerJoin('c.members', 'm2', 'm2.userId = :userBId', {
        userBId: dto.userBId,
      })
      .where('c.isGroup = false')
      .getOne();

    if (existing) {
      return this.findOne(existing.id);
    }

    return this.create({
      isGroup: false,
      creatorId: dto.userAId,
      memberIds: [dto.userBId],
    });
  }

  // Danh sách hội thoại của 1 user, sắp xếp theo tin nhắn mới nhất
  async findAllForUser(userId: number): Promise<Conversation[]> {
    const convs = await this.conversationRepository
      .createQueryBuilder('c')
      .innerJoin('c.members', 'm', 'm.userId = :userId', { userId })
      .leftJoinAndSelect('c.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser')
      .leftJoinAndSelect('c.lastMessage', 'lastMessage')
      .orderBy('c.lastMessageAt', 'DESC')
      .getMany();

    return convs.map((c) => {
      if (!c.isGroup) {
        const otherMember = c.members.find((m) => m.userId !== userId);
        if (otherMember?.user) {
          c.groupName =
            `${otherMember.user.firstName} ${otherMember.user.lastName}`.trim();
        }
      }
      return c;
    });
  }

  async findOne(id: number): Promise<Conversation> {
    const conversation = await this.conversationRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser')
      .leftJoinAndSelect('c.lastMessage', 'lastMessage')
      .where('c.id = :id', { id })
      .getOne();

    if (!conversation) {
      throw new NotFoundException(`Conversation #${id} không tồn tại`);
    }
    return conversation;
  }

  async addMember(
    conversationId: number,
    userId: number,
  ): Promise<ConversationMember> {
    await this.findOne(conversationId); // đảm bảo conversation tồn tại

    const existing = await this.memberRepository.findOne({
      where: { conversationId, userId },
    });
    if (existing) {
      return existing; // đã là thành viên rồi, không thêm trùng
    }

    const member = this.memberRepository.create({ conversationId, userId });
    return this.memberRepository.save(member);
  }

  // Add multiple members or create guest users from invite list
  async addMembers(conversationId: number, dto: AddMemberDto) {
    await this.findOne(conversationId);

    const created: ConversationMember[] = [];

    if (dto.userId) {
      const m = await this.addMember(conversationId, dto.userId);
      return m;
    }

    if (dto.inviteToApp && dto.inviteToApp.length > 0) {
      for (const item of dto.inviteToApp) {
        let user = await this.userRepository.findOne({
          where: { country: item.country, phone: item.phone },
        });
        if (!user) {
          const newUser = this.userRepository.create({
            country: item.country,
            phone: item.phone,
            firstName: item.name,
            lastName: '',
            userType: UserType.GUEST,
          });
          user = await this.userRepository.save(newUser);
        }

        const existing = await this.memberRepository.findOne({
          where: { conversationId, userId: user.id },
        });
        if (!existing) {
          const member = this.memberRepository.create({
            conversationId,
            userId: user.id,
          });
          created.push(await this.memberRepository.save(member));
        }
      }
    }

    return created;
  }

  async leaveConversation(
    conversationId: number,
    userId: number,
  ): Promise<{ success: boolean }> {
    // 1. Kiểm tra cuộc trò chuyện có tồn tại không
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw new NotFoundException('Cuộc trò chuyện không tồn tại.');
    }

    // 2. Tìm thành viên cần xóa
    const member = await this.memberRepository.findOne({
      where: { conversationId, userId },
    });

    if (!member) {
      throw new NotFoundException(
        'Bạn không phải là thành viên của cuộc trò chuyện này.',
      );
    }

    // 3. Xóa thành viên khỏi cuộc trò chuyện (Conversation & Messages vẫn giữ nguyên)
    await this.memberRepository.remove(member);

    // 4. (Tùy chọn) Nếu người rời đi là người tạo nhóm (creator), reset creatorId về null
    if (conversation.creatorId === userId) {
      await this.conversationRepository.update(conversationId, {
        creatorId: undefined,
      });
    }

    return { success: true };
  }
}
