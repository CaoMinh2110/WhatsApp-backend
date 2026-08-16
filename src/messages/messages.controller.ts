import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { MarkSeenDto } from './dto/mark-seen.dto';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  create(@Body() dto: CreateMessageDto) {
    return this.messagesService.create(dto);
  }

  // GET /messages?conversationId=1&limit=30&beforeId=120
  @Get()
  findHistory(
    @Query('conversationId', ParseIntPipe) conversationId: number,
    @Query('limit') limit?: string,
    @Query('beforeId') beforeId?: string,
  ) {
    return this.messagesService.findHistory(
      conversationId,
      limit ? parseInt(limit, 10) : undefined,
      beforeId ? parseInt(beforeId, 10) : undefined,
    );
  }

  @Post('seen')
  markSeen(@Body() dto: MarkSeenDto) {
    return this.messagesService.markSeen(dto);
  }
}
