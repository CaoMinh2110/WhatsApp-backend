import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import { CallsService } from './calls.service';
import { CreateCallDto } from './dto/create-call.dto';
import { CallType } from './entities/call.entity';

@Controller('calls')
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Post()
  create(@Body() dto: CreateCallDto) {
    return this.callsService.create(dto as any);
  }

  // GET /calls?type=outgoing|incoming|missed&userId=123
  @Get()
  findByType(
    @Query('type') type: CallType | null = null,
    @Query('userId') userId?: string,
  ) {
    const parsedUserId = userId ? parseInt(userId, 10) : undefined;
    return this.callsService.findByType(type as any, parsedUserId);
  }

  // DELETE /calls?mode=all|missed&userId=123
  @Delete()
  async clear(
    @Query('mode') mode: 'all' | 'missed' = 'all',
    @Query('userId') userId?: string,
  ) {
    const parsedUserId = userId ? parseInt(userId, 10) : undefined;
    if (mode === 'missed') {
      await this.callsService.clearMissed(parsedUserId);
      return { ok: true };
    }

    await this.callsService.clearAll(parsedUserId);
    return { ok: true };
  }
}
