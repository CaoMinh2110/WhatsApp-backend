import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Repository,
  FindOptionsWhere,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum CallType {
  OUTGOING = 'outgoing',
  INCOMING = 'incoming',
  MISSED = 'missed',
}

@Entity('calls')
export class Call {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, (user) => user.calls, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  userId: number;

  @Column({
    type: 'enum',
    enum: CallType,
    nullable: false,
  })
  type: CallType;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  contactName: string;

  @Column({ nullable: true })
  durationSeconds: number;

  @Column({ nullable: true })
  note: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  endedAt: Date;

  static async findByType(
    repository: Repository<Call>,
    type: CallType | null = null,
    userId?: number,
  ): Promise<Call[]> {
    const where: FindOptionsWhere<Call> = {};

    if (userId !== undefined && userId !== null) {
      where.userId = userId;
    }

    if (type) {
      where.type = type;
    }

    return repository.find({
      where,
      order: {
        createdAt: 'DESC',
      },
    });
  }

  static async clearAll(
    repository: Repository<Call>,
    userId?: number,
  ): Promise<void> {
    const where: FindOptionsWhere<Call> = {};

    if (userId !== undefined && userId !== null) {
      where.userId = userId;
    }

    await repository.delete(where);
  }
}
