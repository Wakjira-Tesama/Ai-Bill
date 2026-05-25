import { Module, forwardRef } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { TelebirrModule } from '../telebirr/telebirr.module';
import { ReceiptsModule } from '../receipts/receipts.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BillsModule } from '../bills/bills.module';

@Module({
  imports: [
    forwardRef(() => TelebirrModule),
    ReceiptsModule,
    NotificationsModule,
    BillsModule,
  ],
  controllers: [PaymentsController],
  // TelebirrService exported from TelebirrModule for checkout endpoint
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
