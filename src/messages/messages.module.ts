import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from './entities/message.entity';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { Conversation } from 'src/conversations/entities/conversation.entity';
import { ConversationMember } from 'src/conversations/entities/conversation-member.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Message, Conversation, ConversationMember]),
  ],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService, TypeOrmModule],
})
export class MessagesModule {}
