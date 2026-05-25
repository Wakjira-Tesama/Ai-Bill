import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getUsers(page = 1, pageSize = 20) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          emailVerified: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async getAllTransactions(page = 1, pageSize = 50) {
    const [items, total] = await Promise.all([
      this.prisma.transaction.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { email: true } }, bill: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.transaction.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async getFailedPayments() {
    return this.prisma.transaction.findMany({
      where: { status: TransactionStatus.FAILED },
      include: { user: { select: { email: true } }, bill: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getAnalytics() {
    const [users, transactions, success, failed] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.transaction.count(),
      this.prisma.transaction.count({ where: { status: 'SUCCESS' } }),
      this.prisma.transaction.count({ where: { status: 'FAILED' } }),
    ]);

    const spending = await this.prisma.transaction.aggregate({
      where: { status: 'SUCCESS' },
      _sum: { amount: true },
    });

    return {
      totalUsers: users,
      totalTransactions: transactions,
      successRate: transactions ? (success / transactions) * 100 : 0,
      failedPayments: failed,
      totalVolume: Number(spending._sum.amount || 0),
    };
  }

  async getSystemLogs(limit = 100) {
    return this.prisma.systemLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
