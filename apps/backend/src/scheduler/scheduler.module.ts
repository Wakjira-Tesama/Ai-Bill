import { Module } from '@nestjs/common';
import { PaymentSchedulerService } from './payment-scheduler.service';
import { QueueModule } from '../queue/queue.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [QueueModule, NotificationsModule],
  providers: [PaymentSchedulerService],
})
export class SchedulerModule {}
