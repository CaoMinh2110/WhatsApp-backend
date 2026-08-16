import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Status } from './entities/status.entity';
import { StatusesService } from './statuses.service';
import { StatusesController } from './statuses.controller';
import { User } from 'src/users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Status, User])],
  providers: [StatusesService],
  controllers: [StatusesController],
  exports: [StatusesService],
})
export class StatusesModule {}
