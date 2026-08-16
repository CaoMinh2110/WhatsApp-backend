import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateStatusDto {
  @IsInt()
  userId: number;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @IsOptional()
  @IsString()
  mediaType?: string;
}
