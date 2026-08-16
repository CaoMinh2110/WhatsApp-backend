import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  MaxLength,
  Matches,
} from 'class-validator';

export class UpdateUserProfileDto {
  @IsString({ message: 'Họ phải là một chuỗi ký tự' })
  @IsNotEmpty({ message: 'Họ không được để trống' })
  firstName: string;

  @IsString({ message: 'Tên phải là một chuỗi ký tự' })
  @IsOptional()
  lastName?: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'Ngày sinh phải đúng định dạng ngày tháng (YYYY-MM-DD)' },
  )
  dob?: string;

  @IsOptional()
  @IsString({ message: 'Mô tả phải là một chuỗi ký tự' })
  @MaxLength(200, { message: 'Mô tả không được vượt quá 200 ký tự' })
  description?: string;

  @IsOptional()
  @IsString({ message: 'Avatar phải là một URL' })
  avatarUrl?: string;
}

export class UpdateUserPhoneNumberDto {
  @IsString({ message: 'Mã quốc gia phải là một chuỗi ký tự' })
  @IsNotEmpty({ message: 'Mã quốc gia không được để trống' })
  @Matches(/^((\+|\b)[A-Z0-9]{2,5})$/, {
    message: 'Mã quốc gia không hợp lệ (ví dụ: +84 hoặc VN)',
  })
  country: string;

  @IsString({ message: 'Số điện thoại phải là một chuỗi ký tự' })
  @IsNotEmpty({ message: 'Số điện thoại không được để trống' })
  @Matches(/^[0-9]{8,15}$/, {
    message: 'Số điện thoại chỉ bao gồm chữ số và dài từ 8 đến 15 ký tự',
  })
  phone: string;
}

export class VerifyTwoFactorForPhoneDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString({ message: 'Mã quốc gia phải là một chuỗi ký tự' })
  @IsNotEmpty({ message: 'Mã quốc gia không được để trống' })
  @Matches(/^((\+|\b)[A-Z0-9]{2,5})$/, {
    message: 'Mã quốc gia không hợp lệ (ví dụ: +84 hoặc VN)',
  })
  country: string;

  @IsString({ message: 'Số điện thoại phải là một chuỗi ký tự' })
  @IsNotEmpty({ message: 'Số điện thoại không được để trống' })
  @Matches(/^[0-9]{8,15}$/, {
    message: 'Số điện thoại chỉ bao gồm chữ số và dài từ 8 đến 15 ký tự',
  })
  phone: string;
}
