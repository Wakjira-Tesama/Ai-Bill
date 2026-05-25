import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { TelebirrService } from '../telebirr/telebirr.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PayBillDto } from './dto/checkout.dto';
import { PrismaService } from '../prisma/prisma.service';
import { generateIdempotencyKey } from '@telebirr/utils';
import { BadRequestException } from '@nestjs/common';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(
    private payments: PaymentsService,
    private telebirr: TelebirrService,
    private prisma: PrismaService,
  ) {}

  @Post('pay')
  @ApiOperation({ summary: 'Manual payment (mock or auto)' })
  pay(@CurrentUser('id') userId: string, @Body() dto: PayBillDto) {
    return this.payments.payManually(userId, dto.billId);
  }

  @Post('checkout')
  @ApiOperation({
    summary: 'Create real Telebirr checkout URL (requires Fabric credentials)',
  })
  async checkout(@CurrentUser('id') userId: string, @Body() dto: PayBillDto) {
    const bill = await this.prisma.bill.findFirst({
      where: { id: dto.billId, userId },
      include: { user: true },
    });
    if (!bill) throw new BadRequestException('Bill not found');
    if (!bill.user.telebirrPhone) {
      throw new BadRequestException(
        'Link your Telebirr number first: PUT /api/v1/telebirr/link-account',
      );
    }

    const idempotencyKey = generateIdempotencyKey(bill.id, bill.nextDueDate);
    const result = await this.telebirr.createCheckout({
      amount: Number(bill.amount),
      currency: bill.currency,
      accountNumber: bill.accountNumber,
      serviceProvider: bill.serviceProvider,
      idempotencyKey,
      payerPhone: bill.user.telebirrPhone,
      billName: bill.name,
      userTelebirrId: bill.user.telebirrAccountId ?? undefined,
    });

    return {
      billId: bill.id,
      telebirrPhone: bill.user.telebirrPhone,
      ...result,
    };
  }

  @Get('history')
  history(
    @CurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.payments.getHistory(userId, page, pageSize);
  }
}
