import { Module, forwardRef } from '@nestjs/common';
import { QueueService } from './queue.service';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [forwardRef(() => PaymentsModule)],
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
