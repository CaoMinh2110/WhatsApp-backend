import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Status } from './entities/status.entity';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class StatusesService {
  constructor(
    @InjectRepository(Status)
    private readonly statusRepository: Repository<Status>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(
    userId: number,
    content?: string,
    mediaUrl?: string,
    mediaType?: string,
  ) {
    const status = this.statusRepository.create({
      userId,
      content,
      mediaUrl,
      mediaType,
    });
    return this.statusRepository.save(status);
  }

  async findAllForUser(userId: number): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { statuses: true },
      order: {
        statuses: { createdAt: 'DESC' }, // Sắp xếp mảng statuses từ mới đến cũ
      },
    });

    return user; // Trả về toàn bộ User object kèm mảng user.statuses
  }

  async findAllForUsers(userIds: number[]) {
    if (!userIds || userIds.length === 0) return [];
    return this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.statuses', 'status')
      .where('user.id IN (:...ids)', { ids: userIds })
      .orderBy('status.createdAt', 'DESC')
      .getMany();
  }
}
