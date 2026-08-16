import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class RegisterDeviceTokenDto {
  @IsNotEmpty()
  @IsNumber()
  userId: number;

  @IsNotEmpty()
  @IsString()
  fcmToken: string;
}
