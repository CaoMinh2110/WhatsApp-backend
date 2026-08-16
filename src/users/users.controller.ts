import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import {
  UpdateUserPhoneNumberDto,
  UpdateUserProfileDto,
  VerifyTwoFactorForPhoneDto,
} from './dto/update-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Patch(':id/phone')
  updatePhoneNumber(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserPhoneNumberDto,
  ) {
    return this.usersService.updatePhoneNumber(id, dto);
  }

  @Patch(':id/profile')
  updateProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserProfileDto,
  ) {
    return this.usersService.updateProfile(id, dto);
  }

  @Patch(':id/verify-phone')
  verifyPhoneNumberUpdateCode(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyTwoFactorForPhoneDto,
  ) {
    return this.usersService.verifyPhoneNumberUpdateCode(id, dto);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }
}
