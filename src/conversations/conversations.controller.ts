import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  Delete,
  Patch,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { FindOrCreateOneToOneDto } from './dto/find-or-create-one-to-one.dto';
import { UpdateGroupConversationDto } from './dto/update-conversation.dto';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  create(@Body() dto: CreateConversationDto) {
    return this.conversationsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGroupConversationDto,
  ) {
    return this.conversationsService.update(id, dto);
  }

  @Post('one-to-one')
  findOrCreateOneToOne(@Body() dto: FindOrCreateOneToOneDto) {
    return this.conversationsService.findOrCreateOneToOne(dto);
  }

  @Get()
  findAllForUser(@Query('userId', ParseIntPipe) userId: number) {
    return this.conversationsService.findAllForUser(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.conversationsService.findOne(id);
  }

  @Post(':id/members')
  addMember(@Param('id', ParseIntPipe) id: number, @Body() dto: AddMemberDto) {
    return this.conversationsService.addMembers(id, dto);
  }

  @Delete(':id/leave')
  leaveConversation(
    @Param('id', ParseIntPipe) id: number,
    @Query('userId', ParseIntPipe) userId: number,
  ) {
    return this.conversationsService.leaveConversation(id, userId);
  }
}
