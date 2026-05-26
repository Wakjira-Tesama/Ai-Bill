import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { NotificationsService } from '../notifications/notifications.service';
import { generateIdempotencyKey, isSameDay, startOfDay } from '@telebirr/utils';

@Injectable()
export class PaymentSchedulerService {
  private readonly logger = new Logger(PaymentSchedulerService.name);

  constructor(
    private prisma: PrismaService,
    private queue: QueueService,
    private notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async processDuePayments() {
    this.logger.log('Running due payment check');
    const today = startOfDay(new Date());

    const dueBills = await this.prisma.bill.findMany({
      where: {
        autoPayEnabled: true,
        paused: false,
        nextDueDate: { lte: today },
      },
    });

    for (const bill of dueBills) {
      if (!isSameDay(bill.nextDueDate, today) && bill.nextDueDate > today) {
        continue;
      }

      const idempotencyKey = generateIdempotencyKey(bill.id, bill.nextDueDate);

      const existingQueue = await this.prisma.paymentQueue.findUnique({
        where: { idempotencyKey },
      });
      if (existingQueue?.status === 'COMPLETED') continue;

      if (!existingQueue) {
        await this.prisma.paymentQueue.create({
          data: {
            userId: bill.userId,
            billId: bill.id,
            scheduledFor: today,
            idempotencyKey,
          },
        });
      }

      await this.queue.enqueuePayment(bill.id);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async sendBillReminders() {
    const bills = await this.prisma.bill.findMany({
      where: { paused: false },
      include: { user: true },
    });

    const today = startOfDay(new Date());

    for (const bill of bills) {
      const due = startOfDay(bill.nextDueDate);
      const diffDays = Math.ceil(
        (due.getTime() - today.getTime()) / 86400000,
      );

      if (diffDays === bill.reminderDays) {
        await this.notifications.notifyUser(
          bill.userId,
          NotificationType.BILL_REMINDER,
          'Upcoming bill',
          `Reminder: ${bill.name} of ${bill.amount} ${bill.currency} is due on ${due.toLocaleDateString('en-ET')}.`,
        );
      }
    }
  }
}
