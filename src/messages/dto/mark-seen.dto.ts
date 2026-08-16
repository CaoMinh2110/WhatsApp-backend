import { IsInt, IsOptional } from 'class-validator';

export class MarkSeenDto {
  @IsInt()
  conversationId: number;

  @IsInt()
  userId: number;

  // nếu không truyền, tự lấy tin nhắn mới nhất trong conversation
  @IsOptional()
  @IsInt()
  lastMessageId?: number;
}
