import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Conversation } from './conversation.entity';

@Entity('conversation_members')
export class ConversationMember {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Conversation, (conversation) => conversation.members, {
    onDelete: 'CASCADE',
  })
  conversation: Conversation;

  @Column()
  conversationId: number;

  @ManyToOne(() => User, (user) => user.conversationMembers, {
    onDelete: 'CASCADE',
  })
  user: User;

  @Column()
  userId: number;

  // id của tin nhắn cuối cùng mà user này đã đọc
  // -> mọi tin nhắn có id <= lastReadMessageId coi như đã "seen"
  @Column({ type: 'int', nullable: true })
  lastReadMessageId: number | null;

  @Column({ nullable: true })
  lastReadAt: Date;

  @CreateDateColumn()
  joinedAt: Date;
}
