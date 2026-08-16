import { IsNotEmpty, IsString } from 'class-validator';

export class FindUserDto {
  @IsString()
  @IsNotEmpty({ message: 'Country không được để trống' })
  country: string;

  @IsString()
  @IsNotEmpty({ message: 'Phone không được để trống' })
  phone: string;
}
