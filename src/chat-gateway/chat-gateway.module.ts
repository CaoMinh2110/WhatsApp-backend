import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { MessagesModule } from '../messages/messages.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { UsersModule } from '../users/users.module';
import { DeviceTokensModule } from '../device-tokens/device-tokens.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MessagesModule,
    ConversationsModule,
    UsersModule,
    DeviceTokensModule,
    NotificationsModule,
  ],
  providers: [ChatGateway],
})
export class ChatGatewayModule {}
