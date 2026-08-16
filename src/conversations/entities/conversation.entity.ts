import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Message } from '../../messages/entities/message.entity';
import { ConversationMember } from './conversation-member.entity';
import { User } from 'src/users/entities/user.entity';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'creatorId' })
  creator: User;

  @Column({ nullable: true })
  creatorId: number;

  // true = group chat, false = chat 1-1
  @Column({ default: false })
  isGroup: boolean;

  // chỉ dùng khi isGroup = true
  @Column({ nullable: true })
  groupName: string;

  @ManyToOne(() => Message, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lastMessageId' })
  lastMessage: Message;

  @Column({ nullable: true })
  lastMessageId: number;

  @Column({ nullable: true })
  lastMessagePreview: string;

  @Index()
  @Column({ nullable: true })
  lastMessageAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ length: 200, nullable: true })
  description: string;

  @Column({ nullable: true })
  mediaUrl: string;

  @OneToMany(() => Message, (message) => message.conversation)
  messages: Message[];

  @OneToMany(() => ConversationMember, (member) => member.conversation)
  members: ConversationMember[];
}
