import { Controller, Get, Put, Body } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IsNumber, Min } from 'class-validator';

class ThresholdDto {
  @IsNumber()
  @Min(0)
  threshold: number;
}

@ApiTags('wallet')
@ApiBearerAuth()
@Controller('wallet')
export class WalletController {
  constructor(private wallet: WalletService) {}

  @Get('balance')
  getBalance(@CurrentUser('id') userId: string) {
    return this.wallet.getBalance(userId);
  }

  @Get('logs')
  getLogs(@CurrentUser('id') userId: string) {
    return this.wallet.getLogs(userId);
  }

  @Put('threshold')
  updateThreshold(
    @CurrentUser('id') userId: string,
    @Body() dto: ThresholdDto,
  ) {
    return this.wallet.updateThreshold(userId, dto.threshold);
  }
}
