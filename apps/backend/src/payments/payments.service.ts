import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import {
  TransactionStatus,
  NotificationType,
  PaymentQueueStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TelebirrService } from '../telebirr/telebirr.service';
import { ReceiptService } from '../receipts/receipt.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BillsService } from '../bills/bills.service';
import { generateIdempotencyKey } from '@telebirr/utils';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private telebirr: TelebirrService,
    private receiptService: ReceiptService,
    private notifications: NotificationsService,
    private billsService: BillsService,
  ) {}

  async payManually(userId: string, billId: string) {
    const bill = await this.prisma.bill.findFirst({
      where: { id: billId, userId },
    });
    if (!bill) throw new BadRequestException('Bill not found');
    return this.processBillPayment(bill.id);
  }

  async processBillPayment(billId: string): Promise<void> {
    const bill = await this.prisma.bill.findUnique({
      where: { id: billId },
      include: { user: true },
    });
    if (!bill || bill.paused) return;

    const idempotencyKey = generateIdempotencyKey(
      bill.id,
      bill.nextDueDate,
    );

    const existingTxn = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
      include: { receipt: true },
    });
    if (existingTxn?.status === TransactionStatus.SUCCESS) {
      if (!existingTxn.receipt && existingTxn.telebirrTxnId) {
        this.logger.warn(
          `Healing missing receipt for successful payment: ${idempotencyKey}`,
        );
        await this.completePayment(
          existingTxn.id,
          bill,
          existingTxn.telebirrTxnId,
          idempotencyKey,
          { healOnly: true },
        );
      } else {
        this.logger.warn(`Duplicate payment blocked: ${idempotencyKey}`);
      }
      return;
    }

    const amount = Number(bill.amount);
    const balance = await this.telebirr.getBalance(
      bill.user.telebirrAccountId ?? undefined,
      bill.user.telebirrPhone ?? undefined,
    );
    const threshold = Number(bill.user.minBalanceThreshold);

    await this.prisma.walletLog.create({
      data: {
        userId: bill.userId,
        balance,
        source: 'pre_payment_check',
      },
    });

    if (balance < amount + threshold) {
      await this.notifications.notifyUser(
        bill.userId,
        NotificationType.LOW_BALANCE,
        'Low Telebirr balance',
        `Insufficient funds to pay ${bill.name}. Balance: ${balance} ETB, required: ${amount + threshold} ETB.`,
      );
      await this.failTransaction(
        bill,
        idempotencyKey,
        'Insufficient wallet balance',
      );
      return;
    }

    let transaction: { id: string };
    if (!existingTxn) {
      transaction = await this.prisma.transaction.create({
        data: {
          userId: bill.userId,
          billId: bill.id,
          amount: bill.amount,
          currency: bill.currency,
          status: TransactionStatus.PROCESSING,
          idempotencyKey,
        },
      });
    } else {
      transaction = await this.prisma.transaction.update({
        where: { id: existingTxn.id },
        data: {
          status: TransactionStatus.RETRYING,
          retryCount: { increment: 1 },
        },
      });
    }

    const result = await this.telebirr.executePayment({
      amount,
      currency: bill.currency,
      accountNumber: bill.accountNumber,
      serviceProvider: bill.serviceProvider,
      idempotencyKey,
      userTelebirrId: bill.user.telebirrAccountId ?? undefined,
      payerPhone: bill.user.telebirrPhone ?? undefined,
      billName: bill.name,
    });

    if (result.requiresUserAction && result.checkoutUrl) {
      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: TransactionStatus.PENDING,
          failureReason: null,
        },
      });
      await this.notifications.notifyUser(
        bill.userId,
        NotificationType.BILL_REMINDER,
        'Complete Telebirr payment',
        `Pay ${bill.name} (${amount} ETB) in Telebirr: ${result.checkoutUrl}`,
      );
      return;
    }

    if (result.success && result.transactionId) {
      await this.completePayment(
        transaction.id,
        bill,
        result.transactionId,
        idempotencyKey,
      );
    } else {
      await this.failTransaction(
        bill,
        idempotencyKey,
        result.message || 'Payment failed',
        transaction.id,
      );
    }
  }

  private async completePayment(
    transactionId: string,
    bill: {
      id: string;
      userId: string;
      name: string;
      serviceProvider: string;
      accountNumber: string;
      amount: Decimal;
      currency: string;
      frequency: import('@prisma/client').BillFrequency;
      nextDueDate: Date;
    },
    telebirrTxnId: string,
    reference: string,
    options?: { healOnly?: boolean },
  ) {
    const paidAt = new Date();
    const existingReceipt = await this.prisma.receipt.findUnique({
      where: { transactionId },
    });
    if (existingReceipt) return;

    if (!options?.healOnly) {
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: {
          status: TransactionStatus.SUCCESS,
          telebirrTxnId,
          paidAt,
        },
      });
    }

    const { pdfUrl } = await this.receiptService.generateAndUpload({
      billName: bill.name,
      provider: bill.serviceProvider,
      amount: Number(bill.amount),
      currency: bill.currency,
      reference,
      transactionId: telebirrTxnId,
      paidAt,
      accountNumber: bill.accountNumber,
    });

    await this.prisma.receipt.create({
      data: {
        userId: bill.userId,
        transactionId,
        pdfUrl,
        provider: bill.serviceProvider,
        reference,
        amount: bill.amount,
        currency: bill.currency,
        paidAt,
      },
    });

    if (!options?.healOnly) {
      await this.billsService.advanceNextDueDate(
        bill.id,
        bill.frequency,
        bill.nextDueDate,
      );

      const msg = `Your ${bill.name} bill of ${bill.amount} ${bill.currency} was successfully paid via Telebirr on ${paidAt.toLocaleDateString('en-ET')}.`;
      await this.notifications.notifyUser(
        bill.userId,
        NotificationType.PAYMENT_SUCCESS,
        'Payment successful',
        msg,
      );

      await this.prisma.paymentQueue.updateMany({
        where: { idempotencyKey: reference },
        data: {
          status: PaymentQueueStatus.COMPLETED,
          processedAt: paidAt,
        },
      });
    }
  }

  private async failTransaction(
    bill: { id: string; userId: string; name: string; amount: Decimal; currency: string },
    idempotencyKey: string,
    reason: string,
    transactionId?: string,
  ) {
    if (transactionId) {
      await this.prisma.transaction.update({
        where: { id: transactionId },
        data: { status: TransactionStatus.FAILED, failureReason: reason },
      });
    }

    await this.notifications.notifyUser(
      bill.userId,
      NotificationType.PAYMENT_FAILED,
      'Payment failed',
      `Failed to pay ${bill.name}: ${reason}`,
    );

    await this.prisma.paymentQueue.updateMany({
      where: { idempotencyKey },
      data: { status: PaymentQueueStatus.FAILED, lastError: reason },
    });

    await this.prisma.logSystem('error', 'Payment failed', {
      billId: bill.id,
      reason,
    }, bill.userId);
  }

  async handleWebhook(
    idempotencyKey: string,
    telebirrTxnId: string,
    success: boolean,
  ) {
    const txn = await this.prisma.transaction.findUnique({
      where: { idempotencyKey },
      include: { bill: true },
    });
    if (!txn || !txn.bill) return;

    if (success && txn.status !== TransactionStatus.SUCCESS) {
      await this.completePayment(
        txn.id,
        txn.bill,
        telebirrTxnId,
        idempotencyKey,
      );
    }
  }

  async getHistory(userId: string, page = 1, pageSize = 20) {
    const [items, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { bill: true, receipt: true },
      }),
      this.prisma.transaction.count({ where: { userId } }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }
}
