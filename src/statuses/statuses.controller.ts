import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { StatusesService } from './statuses.service';
import { CreateStatusDto } from './dto/create-status.dto';

@Controller('statuses')
export class StatusesController {
  constructor(private readonly statusesService: StatusesService) {}

  @Post()
  create(@Body() dto: CreateStatusDto) {
    return this.statusesService.create(
      dto.userId,
      dto.content,
      dto.mediaUrl,
      dto.mediaType,
    );
  }

  @Get('user/:userId')
  findAllForUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.statusesService.findAllForUser(userId);
  }

  @Post('users')
  findAllForUsers(@Body('userIds') userIds: number[]) {
    return this.statusesService.findAllForUsers(userIds);
  }
}
