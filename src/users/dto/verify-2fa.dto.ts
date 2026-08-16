import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class VerifyTwoFactorDto {
  @IsInt()
  userId: number;

  @IsString()
  @IsNotEmpty()
  code: string;
}
