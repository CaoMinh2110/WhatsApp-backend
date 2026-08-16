import { IsBoolean, IsInt } from 'class-validator';

export class ToggleTwoFactorDto {
  @IsInt()
  userId: number;

  @IsBoolean()
  enabled: boolean;
}
