import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class PayBillDto {
  @ApiProperty()
  @IsString()
  billId: string;
}
