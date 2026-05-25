import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsOptional,
  IsInt,
  Min,
  IsDateString,
} from 'class-validator';
import { BillCategory, BillFrequency } from '@prisma/client';

export class CreateBillDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ enum: BillCategory })
  @IsEnum(BillCategory)
  category: BillCategory;

  @ApiProperty()
  @IsString()
  serviceProvider: string;

  @ApiProperty()
  @IsString()
  accountNumber: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiPropertyOptional({ default: 'ETB' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty()
  @IsDateString()
  dueDate: string;

  @ApiProperty({ enum: BillFrequency })
  @IsEnum(BillFrequency)
  frequency: BillFrequency;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoPayEnabled?: boolean;

  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  reminderDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateBillDto extends PartialType(CreateBillDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  paused?: boolean;
}
