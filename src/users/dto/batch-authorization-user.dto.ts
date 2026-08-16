import { IsArray, ValidateNested, IsNotEmpty, IsString } from 'class-validator';
import { Type } from 'class-transformer';

class UserIdentifierDto {
  @IsString()
  @IsNotEmpty({ message: 'Country không được để trống' })
  country: string;

  @IsString()
  @IsNotEmpty({ message: 'Phone không được để trống' })
  phone: string;
}

export class BatchCheckUserDto {
  @IsArray({ message: 'users phải là một mảng' })
  @ValidateNested({ each: true })
  @Type(() => UserIdentifierDto)
  users: UserIdentifierDto[];
}
