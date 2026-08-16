import { IsNotEmpty, IsNumber } from 'class-validator';

export class FindOrCreateOneToOneDto {
  @IsNotEmpty()
  @IsNumber()
  userAId: number;

  @IsNotEmpty()
  @IsNumber()
  userBId: number;
}
