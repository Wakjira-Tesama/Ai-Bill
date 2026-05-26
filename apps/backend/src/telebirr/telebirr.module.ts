import { Module, forwardRef } from '@nestjs/common';
import { TelebirrService } from './telebirr.service';
import { TelebirrController } from './telebirr.controller';
import { PaymentsModule } from '../payments/payments.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [forwardRef(() => PaymentsModule), UsersModule],
  providers: [TelebirrService],
  controllers: [TelebirrController],
  exports: [TelebirrService],
})
export class TelebirrModule {}
