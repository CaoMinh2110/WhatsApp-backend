import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Conversation } from '../../conversations/entities/conversation.entity';

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Conversation, (conversation) => conversation.messages, {
    onDelete: 'CASCADE',
  })
  conversation: Conversation;

  @Column()
  conversationId: number;

  @ManyToOne(() => User, (user) => user.messages, { onDelete: 'CASCADE' })
  sender: User;

  @Column()
  senderId: number;

  @Column('text', { nullable: true })
  content: string;

  @Column({ nullable: true })
  mediaUrl: string;

  @Column('enum', {
    enum: ['image', 'video', 'audio', 'file'],
    nullable: true,
  })
  mediaType: string;

  @CreateDateColumn()
  createdAt: Date;
}
