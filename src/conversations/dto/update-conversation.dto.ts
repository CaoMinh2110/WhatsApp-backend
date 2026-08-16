import { IsOptional, IsString } from 'class-validator';

export class UpdateGroupConversationDto {
  @IsOptional()
  @IsString()
  groupName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  mediaUrl?: string;
}
