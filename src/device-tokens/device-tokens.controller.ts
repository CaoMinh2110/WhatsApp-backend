import { Controller, Post, Body, Delete, Param } from '@nestjs/common';
import { DeviceTokensService } from './device-tokens.service';
import { RegisterDeviceTokenDto } from './dto/register-device-token.dto';

@Controller('device-tokens')
export class DeviceTokensController {
  constructor(private readonly deviceTokensService: DeviceTokensService) {}

  // App Android gọi API này sau khi lấy được FCM registration token
  @Post()
  register(@Body() dto: RegisterDeviceTokenDto) {
    return this.deviceTokensService.register(dto);
  }

  @Delete(':token')
  remove(@Param('token') token: string) {
    return this.deviceTokensService.remove(token);
  }
}
