import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async monthlySpending(userId: string, year: number) {
    const months = [];
    for (let m = 0; m < 12; m++) {
      const start = new Date(year, m, 1);
      const end = new Date(year, m + 1, 0, 23, 59, 59);
      const agg = await this.prisma.transaction.aggregate({
        where: {
          userId,
          status: 'SUCCESS',
          paidAt: { gte: start, lte: end },
        },
        _sum: { amount: true },
        _count: true,
      });
      months.push({
        month: m + 1,
        total: Number(agg._sum.amount || 0),
        count: agg._count,
      });
    }
    return months;
  }

  async categoryBreakdown(userId: string, year: number, month: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const transactions = await this.prisma.transaction.findMany({
      where: {
        userId,
        status: 'SUCCESS',
        paidAt: { gte: start, lte: end },
      },
      include: { bill: true },
    });

    const byCategory: Record<string, number> = {};
    for (const t of transactions) {
      const cat = t.bill?.category || 'OTHER';
      byCategory[cat] = (byCategory[cat] || 0) + Number(t.amount);
    }
    return Object.entries(byCategory).map(([category, total]) => ({
      category,
      total,
    }));
  }

  async yearlySummary(userId: string, year: number) {
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59);

    const [agg, byCategory] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: {
          userId,
          status: 'SUCCESS',
          paidAt: { gte: start, lte: end },
        },
        _sum: { amount: true },
        _count: true,
      }),
      this.categoryBreakdown(userId, year, 1),
    ]);

    const monthly = await this.monthlySpending(userId, year);
    return {
      year,
      totalExpenses: Number(agg._sum.amount || 0),
      transactionCount: agg._count,
      monthly,
      topCategories: byCategory.sort((a, b) => b.total - a.total).slice(0, 5),
    };
  }
}
