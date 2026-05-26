import {
  Body,
  Controller,
  Headers,
  Post,
  Get,
  BadRequestException,
  Put,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';
import { TelebirrService } from './telebirr.service';
import { PaymentsService } from '../payments/payments.service';
import { UsersService } from '../users/users.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class LinkTelebirrDto {
  @IsString()
  @Matches(/^(\+?251|0)?9\d{8}$/)
  phone: string;
}

@ApiTags('telebirr')
@Controller('telebirr')
export class TelebirrController {
  constructor(
    private telebirr: TelebirrService,
    private payments: PaymentsService,
    private users: UsersService,
  ) {}

  @Public()
  @Get('status')
  @ApiOperation({ summary: 'Telebirr integration status' })
  status() {
    return this.telebirr.getIntegrationStatus();
  }

  @ApiBearerAuth()
  @Put('link-account')
  @ApiOperation({ summary: 'Link your Telebirr mobile number' })
  async linkAccount(
    @CurrentUser('id') userId: string,
    @Body() dto: LinkTelebirrDto,
  ) {
    const linked = this.telebirr.linkPhone(dto.phone);
    const user = await this.users.updateProfile(userId, linked);
    return {
      message: 'Telebirr account linked',
      telebirrPhone: user.telebirrPhone,
      telebirrAccountId: user.telebirrAccountId,
      note: 'Real payments require merchant API keys from Ethio Telecom Developer Portal.',
    };
  }

  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Telebirr payment callback' })
  async webhook(
    @Body() body: Record<string, unknown>,
    @Headers('x-telebirr-signature') signature: string,
  ) {
    const isMock = process.env.TELEBIRR_MOCK !== 'false';
    if (
      !isMock &&
      (!signature || !this.telebirr.validateWebhookSignature(body, signature))
    ) {
      throw new BadRequestException('Invalid signature');
    }

    const txnId = String(body.transactionId || body.tradeNo || body.trans_id || '');
    const status = String(body.status || body.tradeStatus || body.order_status || '');
    const idempotencyKey = String(
      body.outTradeNo || body.merch_order_id || body.merchOrderId || '',
    );

    if (txnId && idempotencyKey) {
      const ok =
        status === 'SUCCESS' ||
        status === 'PAY_SUCCESS' ||
        status === 'Payed' ||
        status === '0';
      await this.payments.handleWebhook(idempotencyKey, txnId, ok);
    }

    return { code: '0', message: 'success' };
  }
}
