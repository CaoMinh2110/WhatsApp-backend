import { Controller, Post, Patch, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { FindUserDto } from './dto/find-user.dto';
import { VerifyTwoFactorDto } from './dto/verify-2fa.dto';
import { BatchFindUserDto } from './dto/batch-find-user.dto';
import { ToggleTwoFactorDto } from './dto/toggle-two-factor.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Đăng ký / tìm user (có thể trigger 2FA)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // Authenticate: tìm user và trigger 2FA nếu bật
  @Post('authenticate')
  authenticate(@Body() dto: FindUserDto) {
    return this.authService.authenticate(dto);
  }

  // Tìm user theo country + phone
  @Post('find-user')
  findUser(@Body() dto: FindUserDto) {
    return this.authService.findUser(dto);
  }

  // Tìm nhiều user
  @Post('find-users')
  findUsers(@Body() dto: BatchFindUserDto) {
    return this.authService.findUsers(dto);
  }

  // Xác thực mã 2FA
  @Post('verify-2fa')
  verifyTwoFactor(@Body() dto: VerifyTwoFactorDto) {
    return this.authService.verifyTwoFactor(dto);
  }

  // Activate account with code sent via SMS (activation flow)
  @Post('activate')
  activate(@Body() dto: VerifyTwoFactorDto) {
    return this.authService.activateUser(dto);
  }

  // Resend activation / 2FA code by country + phone
  @Post('resend-2fa')
  resendTwoFactor(@Body() dto: FindUserDto) {
    return this.authService.resendTwoFactor(dto);
  }

  // Bật/tắt xác thực 2 bước
  @Patch('two-factor')
  toggleTwoFactor(@Body() dto: ToggleTwoFactorDto) {
    return this.authService.toggleTwoFactor(dto);
  }
}
