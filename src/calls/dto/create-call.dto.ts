import { IsEnum, IsNumber, IsOptional, IsString, IsISO8601 } from 'class-validator';
import { CallType } from '../entities/call.entity';

export class CreateCallDto {
  @IsNumber()
  userId: number;

  @IsEnum(CallType)
  type: CallType;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsNumber()
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsISO8601()
  startedAt?: string;

  @IsOptional()
  @IsISO8601()
  endedAt?: string;
}
