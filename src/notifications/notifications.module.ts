import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { DeviceTokensModule } from '../device-tokens/device-tokens.module';

@Module({
  imports: [DeviceTokensModule],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
