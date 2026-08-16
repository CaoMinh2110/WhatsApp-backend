import {
  ArrayNotEmpty,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateMessageDto {
  @IsInt()
  conversationId: number;

  @IsInt()
  senderId: number;

  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @IsOptional()
  @IsIn(['image', 'video', 'audio', 'file'])
  mediaType?: string;
}

export class CreateMultipleFilesMessageDto {
  @IsInt()
  conversationId: number;

  @IsInt()
  senderId: number;

  @ArrayNotEmpty()
  @IsString({ each: true })
  files: UploadFileItem[];
}

interface UploadFileItem {
  mediaUrl: string;
  mediaType: string;
}
