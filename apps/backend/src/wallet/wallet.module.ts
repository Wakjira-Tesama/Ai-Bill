import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { TelebirrModule } from '../telebirr/telebirr.module';

@Module({
  imports: [TelebirrModule],
  controllers: [WalletController],
  providers: [WalletService],
})
export class WalletModule {}
