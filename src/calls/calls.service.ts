import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Call, CallType } from './entities/call.entity';

@Injectable()
export class CallsService {
  constructor(
    @InjectRepository(Call)
    private readonly callRepository: Repository<Call>,
  ) {}

  async create(data: Partial<Call>) {
    const call = this.callRepository.create(data);
    return this.callRepository.save(call);
  }

  async findByType(type: CallType | null = null, userId?: number) {
    return Call.findByType(this.callRepository, type, userId);
  }

  async clearAll(userId?: number): Promise<void> {
    await Call.clearAll(this.callRepository, userId);
  }
  
  async clearMissed(userId?: number): Promise<void> {
    const where: any = { type: CallType.MISSED };
    if (userId !== undefined && userId !== null) where.userId = userId;
    await this.callRepository.delete(where);
  }
}
