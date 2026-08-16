import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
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
  firstName: string;

  @IsString()
  lastName: string;
}

export class CreateConversationDto {
  @IsBoolean()
  isGroup: boolean;

  @IsOptional()
  @IsString()
  groupName?: string;

  @IsArray()
  memberIds: number[];

  @IsNotEmpty()
  creatorId: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InviteToAppDto)
  inviteToApp?: InviteToAppDto[];

  @IsOptional()
  @IsString()
  stringSMS?: string | null;
}
