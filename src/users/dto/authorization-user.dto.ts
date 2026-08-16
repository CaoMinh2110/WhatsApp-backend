import { IsNotEmpty, IsString } from 'class-validator';

export class CheckUserDto {
  @IsString()
  @IsNotEmpty({ message: 'Country không được để trống' })
  country: string;

  @IsString()
  @IsNotEmpty({ message: 'Phone không được để trống' })
  phone: string;
}
