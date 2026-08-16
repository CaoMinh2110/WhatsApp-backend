import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsArray,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';

class InviteToAppDto {
  @IsString()
  @IsNotEmpty()
  country: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}

export class AddMemberDto {
  @IsOptional()
  @IsNotEmpty()
  @IsNumber()
  userId?: number;

  @IsOptional()
  @IsArray()
  @Type(() => InviteToAppDto)
  inviteToApp?: InviteToAppDto[];
}
