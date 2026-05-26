import {
  Injectable,
  OnModuleInit,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job } from 'bullmq';
import { PaymentsService } from '../payments/payments.service';

export const PAYMENT_QUEUE = 'payment-processing';

@Injectable()
export class QueueService implements OnModuleInit {
  private readonly logger = new Logger(QueueService.name);
  private readonly connection: {
    host: string;
    port: number;
    maxRetriesPerRequest: null;
  };
  private paymentQueue: Queue;
  private worker!: Worker;

  constructor(
    private config: ConfigService,
    @Inject(forwardRef(() => PaymentsService))
    private payments: PaymentsService,
  ) {
    this.connection = {
      host: config.get('REDIS_HOST') || 'localhost',
      port: Number(config.get('REDIS_PORT') || 6379),
      maxRetriesPerRequest: null,
    };
    this.paymentQueue = new Queue(PAYMENT_QUEUE, {
      connection: this.connection,
    });
  }

  onModuleInit() {
    this.worker = new Worker(
      PAYMENT_QUEUE,
      async (job: Job<{ billId: string }>) => {
        this.logger.log(
          `Processing payment job ${job.id} for bill ${job.data.billId}`,
        );
        await this.payments.processBillPayment(job.data.billId);
      },
      {
        connection: this.connection,
        concurrency: 5,
      },
    );

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Job ${job?.id} failed: ${err.message}`);
    });
  }

  async enqueuePayment(billId: string, delayMs = 0) {
    return this.paymentQueue.add(
      'process-payment',
      { billId },
      {
        delay: delayMs,
        attempts: 3,
        backoff: { type: 'exponential', delay: 60000 },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    );
  }
}
