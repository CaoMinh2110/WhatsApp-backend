import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OtpService } from './otp.service';
import { TwoFactorCode } from '../users/entities/two-factor-code.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TwoFactorCode])],
  providers: [OtpService],
  exports: [OtpService], // 👈 Export OtpService để dùng chung
})
export class OtpModule {}
