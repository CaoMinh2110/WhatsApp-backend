import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TwoFactorCode } from '../users/entities/two-factor-code.entity';
import { VerifyTwoFactorDto } from '../auth/dto/verify-2fa.dto';

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(TwoFactorCode)
    private readonly twoFactorRepository: Repository<TwoFactorCode>,
  ) {}

  async createActivationCode(userId: number): Promise<Date> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 phút

    const record = this.twoFactorRepository.create({
      userId,
      code,
      expiresAt,
      used: false,
    });
    await this.twoFactorRepository.save(record);

    return expiresAt;
  }

  async findLatestUnusedCode(userId: number): Promise<TwoFactorCode | null> {
    return this.twoFactorRepository.findOne({
      where: { userId, used: false },
      order: { createdAt: 'DESC' },
    });
  }

  async verifyOtpCode(dto: VerifyTwoFactorDto): Promise<boolean> {
    const record = await this.twoFactorRepository.findOne({
      where: { userId: dto.userId, code: dto.code, used: false },
    });

    if (!record) {
      throw new BadRequestException('Mã OTP / 2FA không hợp lệ');
    }

    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Mã OTP / 2FA đã hết hạn');
    }

    record.used = true;
    await this.twoFactorRepository.save(record);
    return true;
  }
}
