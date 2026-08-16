import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserType } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import {
  UpdateUserPhoneNumberDto,
  UpdateUserProfileDto,
  VerifyTwoFactorForPhoneDto,
} from './dto/update-user.dto';
import { OtpService } from '../otp/otp.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    private readonly otpService: OtpService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create({
      ...dto,
      userType: UserType.USED,
    });
    return this.userRepository.save(user);
  }

  async updateProfile(id: number, dto: UpdateUserProfileDto): Promise<User> {
    const user = await this.findOne(id);

    if (!user) {
      throw new NotFoundException(`User #${id} không tồn tại`);
    } else if (
      user.firstName !== dto.firstName ||
      user.lastName !== dto.lastName ||
      user.description !== dto.description ||
      user.avatarUrl !== dto.avatarUrl
    ) {
      Object.assign(user, dto);
      return this.userRepository.save(user);
    }
    return user;
  }

  async updatePhoneNumber(
    id: number,
    dto: UpdateUserPhoneNumberDto,
  ): Promise<{ twoFactorRequired: boolean; expiresAt: Date }> {
    const user = await this.findOne(id);

    const userFindByPhone = await this.userRepository.findOne({
      where: { country: dto.country, phone: dto.phone },
    });
    if (userFindByPhone && userFindByPhone.id !== id) {
      throw new Error('Số điện thoại đã được sử dụng');
    }

    // Gọi trực tiếp OtpService
    const expiresAt = await this.otpService.createActivationCode(user.id);
    return { twoFactorRequired: true, expiresAt };
  }

  async verifyPhoneNumberUpdateCode(
    id: number,
    dto: VerifyTwoFactorForPhoneDto,
  ): Promise<User> {
    // Gọi trực tiếp OtpService
    await this.otpService.verifyOtpCode({
      userId: id,
      code: dto.code,
    });

    const user = await this.findOne(id);
    Object.assign(user, dto);
    return this.userRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User #${id} không tồn tại`);
    }
    return user;
  }

  async findOrCreate(
    country: string,
    phone: string,
    defaults?: Partial<User>,
  ): Promise<User> {
    let user = await this.userRepository.findOne({
      where: { country, phone },
    });

    if (user) {
      return user;
    }

    user = this.userRepository.create({
      country,
      phone,
      firstName: defaults?.firstName ?? phone,
      lastName: defaults?.lastName ?? '',
      dob: defaults?.dob,
      description: defaults?.description,
      userType: UserType.GUEST,
    });

    return this.userRepository.save(user);
  }
}
