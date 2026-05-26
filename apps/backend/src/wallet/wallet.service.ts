import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TelebirrService } from '../telebirr/telebirr.service';

@Injectable()
export class WalletService {
  constructor(
    private prisma: PrismaService,
    private telebirr: TelebirrService,
  ) {}

  async getBalance(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const balance = await this.telebirr.getBalance(
      user?.telebirrAccountId ?? undefined,
    );

    await this.prisma.walletLog.create({
      data: {
        userId,
        balance,
        source: 'balance_check',
      },
    });

    return {
      balance,
      currency: 'ETB',
      minBalanceThreshold: Number(user?.minBalanceThreshold ?? 500),
      telebirrLinked: !!user?.telebirrAccountId,
    };
  }

  async updateThreshold(userId: string, threshold: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { minBalanceThreshold: threshold },
    });
  }

  async getLogs(userId: string, limit = 30) {
    return this.prisma.walletLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
