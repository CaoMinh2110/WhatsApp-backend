import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserType } from '../users/entities/user.entity';
import { TwoFactorCode } from '../users/entities/two-factor-code.entity';
import { RegisterDto } from './dto/register.dto';
import { FindUserDto } from './dto/find-user.dto';
import { VerifyTwoFactorDto } from './dto/verify-2fa.dto';
import { BatchFindUserDto } from './dto/batch-find-user.dto';
import { ToggleTwoFactorDto } from './dto/toggle-two-factor.dto';
import { OtpService } from '../otp/otp.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly otpService: OtpService,
    @InjectRepository(TwoFactorCode)
    private readonly twoFactorRepository: Repository<TwoFactorCode>,
  ) {}

  async createActivationCode(userId: number): Promise<Date> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const record = this.twoFactorRepository.create({
      userId,
      code,
      expiresAt,
      used: false,
    });
    await this.twoFactorRepository.save(record);

    return expiresAt;
  }

  private async findLatestUnusedCode(
    userId: number,
  ): Promise<TwoFactorCode | null> {
    return this.twoFactorRepository.findOne({
      where: { userId, used: false },
      order: { createdAt: 'DESC' },
    });
  }

  // Register: tạo user mới hoặc cập nhật guest/inactivate
  async register(dto: RegisterDto): Promise<User> {
    const existing = await this.userRepository.findOne({
      where: { country: dto.country, phone: dto.phone },
    });

    if (!existing) {
      const user = this.userRepository.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        dob: dto.dob ? new Date(dto.dob) : undefined,
        description: dto.description,
        avatarUrl: dto.avatarUrl,
        country: dto.country,
        phone: dto.phone,
        userType: UserType.INACTIVATE,
      });

      const saved = await this.userRepository.save(user);
      await this.otpService.createActivationCode(saved.id);
      return saved;
    }

    if (existing.userType === UserType.USED) {
      throw new BadRequestException('User đã tồn tại');
    }

    existing.firstName = dto.firstName ?? existing.firstName;
    existing.lastName = dto.lastName ?? existing.lastName;
    existing.dob = dto.dob ? new Date(dto.dob) : existing.dob;
    existing.description = dto.description ?? existing.description;
    existing.avatarUrl = dto.avatarUrl ?? existing.avatarUrl;

    if (existing.userType === UserType.GUEST) {
      existing.userType = UserType.USED;
      existing.firstName = dto.firstName ?? existing.firstName;
      existing.lastName = dto.lastName ?? existing.lastName;
      existing.dob = dto.dob ? new Date(dto.dob) : existing.dob;
      existing.description = dto.description ?? existing.description;
      existing.avatarUrl = dto.avatarUrl ?? existing.avatarUrl;
      return this.userRepository.save(existing);
    }

    // existing.userType === INACTIVATE
    existing.firstName = dto.firstName ?? existing.firstName;
    existing.lastName = dto.lastName ?? existing.lastName;
    existing.dob = dto.dob ? new Date(dto.dob) : existing.dob;
    existing.description = dto.description ?? existing.description;
    existing.avatarUrl = dto.avatarUrl ?? existing.avatarUrl;
    const saved = await this.userRepository.save(existing);
    const latestCode = await this.otpService.findLatestUnusedCode(saved.id);
    if (
      !latestCode ||
      (latestCode.expiresAt && latestCode.expiresAt.getTime() < Date.now())
    ) {
      await this.otpService.createActivationCode(saved.id);
    }
    return saved;
  }

  // Authenticate: tìm user và nếu bật 2FA trả về yêu cầu mã, nếu không trả về user
  async authenticate(
    dto: FindUserDto,
  ): Promise<
    | User
    | { twoFactorRequired: boolean; expiresAt: Date }
    | { activationRequired: boolean; expiresAt: Date }
    | { canRegister: true }
  > {
    const user = await this.userRepository.findOne({
      where: { country: dto.country, phone: dto.phone },
    });

    if (!user) {
      throw new NotFoundException('User không tồn tại');
    }

    if (user.userType === UserType.USED) {
      if (user.twoFactorEnabled) {
        const expiresAt = await this.createActivationCode(user.id);
        return { twoFactorRequired: true, expiresAt };
      }
      return user;
    }

    if (user.userType === UserType.GUEST) {
      return user;
    }

    // INACTIVATE
    const latestCode = await this.findLatestUnusedCode(user.id);
    if (
      latestCode &&
      latestCode.expiresAt &&
      latestCode.expiresAt.getTime() > Date.now()
    ) {
      return {
        activationRequired: true,
        expiresAt: latestCode.expiresAt,
      };
    }

    return { canRegister: true };
  }

  // Find user by country + phone. If missing, create a guest user to keep the endpoint stable.
  async findUser(dto: FindUserDto): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { country: dto.country, phone: dto.phone },
    });

    if (user) {
      return user;
    }

    const createdUser = this.userRepository.create({
      country: dto.country,
      phone: dto.phone,
      firstName: dto.phone,
      lastName: '',
      userType: UserType.GUEST,
    });

    return this.userRepository.save(createdUser);
  }

  // Find multiple users
  async findUsers(dto: BatchFindUserDto): Promise<User[]> {
    const where = dto.users.map((item) => ({
      country: item.country,
      phone: item.phone,
    }));

    return this.userRepository.find({ where });
  }

  // Verify 2FA code
  async verifyTwoFactor(dto: VerifyTwoFactorDto): Promise<User> {
    await this.otpService.verifyOtpCode(dto);

    const user = await this.userRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) throw new NotFoundException('User không tồn tại');

    return user;
  }

  async activateUser(dto: VerifyTwoFactorDto): Promise<User> {
    await this.otpService.verifyOtpCode(dto);

    const user = await this.userRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) throw new NotFoundException('User không tồn tại');

    if (user.userType !== UserType.INACTIVATE) {
      throw new BadRequestException('Chỉ user inactivate mới có thể kích hoạt');
    }

    user.userType = UserType.USED;
    return this.userRepository.save(user);
  }

  async resendTwoFactor(
    dto: FindUserDto,
  ): Promise<{ expiresAt: Date; activation: boolean }> {
    const user = await this.userRepository.findOne({
      where: { country: dto.country, phone: dto.phone },
    });

    if (!user) {
      throw new NotFoundException('User không tồn tại');
    }

    if (user.userType === UserType.GUEST) {
      throw new BadRequestException('Guest phải đăng ký trước khi nhận mã');
    }

    if (user.userType === UserType.INACTIVATE) {
      const expiresAt = await this.createActivationCode(user.id);
      return { expiresAt, activation: true };
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('User hiện không yêu cầu mã 2SV');
    }

    const expiresAt = await this.createActivationCode(user.id);
    return { expiresAt, activation: false };
  }

  async toggleTwoFactor(dto: ToggleTwoFactorDto): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) {
      throw new NotFoundException('User không tồn tại');
    }

    user.twoFactorEnabled = dto.enabled;
    return this.userRepository.save(user);
  }

  // Khởi tạo user cho danh sách số điện thoại khi login lần đầu.
  // Nếu user chưa tồn tại thì tạo mới với activate = false.
  async initializeUsersIfNotExists(dto: BatchFindUserDto): Promise<User[]> {
    const uniqueUsers = dto.users.filter(
      (item, index, arr) =>
        index ===
        arr.findIndex(
          (candidate) =>
            candidate.country === item.country &&
            candidate.phone === item.phone,
        ),
    );

    const createdUsers: User[] = [];

    for (const item of uniqueUsers) {
      const existing = await this.userRepository.findOne({
        where: { country: item.country, phone: item.phone },
      });

      if (existing) {
        createdUsers.push(existing);
        continue;
      }

      const newUser = this.userRepository.create({
        country: item.country,
        phone: item.phone,
        firstName: item.phone,
        lastName: '',
        userType: UserType.GUEST,
      });

      const savedUser = await this.userRepository.save(newUser);
      createdUsers.push(savedUser);
    }

    return createdUsers;
  }
}
