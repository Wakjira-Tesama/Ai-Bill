import { Module } from '@nestjs/common';
import { ReceiptService } from './receipt.service';
import { ReceiptsController } from './receipts.controller';
import { ReceiptsService } from './receipts.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  providers: [ReceiptService, ReceiptsService],
  controllers: [ReceiptsController],
  exports: [ReceiptService, ReceiptsService],
})
export class ReceiptsModule {}
