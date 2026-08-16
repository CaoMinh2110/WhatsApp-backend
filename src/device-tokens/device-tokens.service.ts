import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceToken } from './entities/device-token.entity';
import { RegisterDeviceTokenDto } from './dto/register-device-token.dto';

@Injectable()
export class DeviceTokensService {
  constructor(
    @InjectRepository(DeviceToken)
    private readonly deviceTokenRepository: Repository<DeviceToken>,
  ) {}

  async register(dto: RegisterDeviceTokenDto): Promise<DeviceToken> {
    // Nếu token này đã tồn tại (vd user logout/login lại trên cùng máy),
    // update lại userId thay vì tạo bản ghi trùng.
    const existing = await this.deviceTokenRepository.findOne({
      where: { fcmToken: dto.fcmToken },
    });

    if (existing) {
      existing.userId = dto.userId;
      return this.deviceTokenRepository.save(existing);
    }

    const token = this.deviceTokenRepository.create(dto);
    return this.deviceTokenRepository.save(token);
  }

  // Dùng ở bước tích hợp FCM sau này: lấy hết token của 1 user để push
  async findTokensByUserId(userId: number): Promise<string[]> {
    const tokens = await this.deviceTokenRepository.find({
      where: { userId },
    });
    return tokens.map((t) => t.fcmToken);
  }

  async remove(fcmToken: string): Promise<void> {
    await this.deviceTokenRepository.delete({ fcmToken });
  }
}
