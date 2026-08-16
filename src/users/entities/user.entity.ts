import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Message } from '../../messages/entities/message.entity';
import { DeviceToken } from '../../device-tokens/entities/device-token.entity';
import { ConversationMember } from '../../conversations/entities/conversation-member.entity';
import { Call } from '../../calls/entities/call.entity';
import { Status } from 'src/statuses/entities/status.entity';

export enum UserType {
  USED = 'used',
  GUEST = 'guest',
  INACTIVATE = 'inactivate',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ type: 'date', nullable: true })
  dob: Date;

  @Column({ length: 200, nullable: true })
  description: string;

  @Column({ nullable: true })
  avatarUrl: string;

  @OneToMany(() => Status, (status) => status.user)
  statuses: Status[];

  @Column({ nullable: false })
  country: string;

  @Column({ nullable: false, unique: true })
  phone: string;

  @Column({
    type: 'enum',
    enum: UserType,
    default: UserType.USED,
  })
  userType: UserType;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Message, (message) => message.sender)
  messages: Message[];

  @OneToMany(() => DeviceToken, (token) => token.user)
  deviceTokens: DeviceToken[];

  @OneToMany(() => ConversationMember, (member) => member.user)
  conversationMembers: ConversationMember[];

  @OneToMany(() => Call, (call) => call.user)
  calls: Call[];

  @Column({ default: false })
  twoFactorEnabled: boolean;
}
