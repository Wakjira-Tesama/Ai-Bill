import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReceiptsService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    userId: string,
    opts: { page?: number; pageSize?: number; category?: string; month?: string },
  ) {
    const page = opts.page || 1;
    const pageSize = opts.pageSize || 20;
    const where: Record<string, unknown> = { userId };

    if (opts.month) {
      const [year, month] = opts.month.split('-').map(Number);
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);
      where.paidAt = { gte: start, lte: end };
    }

    const [items, total] = await Promise.all([
      this.prisma.receipt.findMany({
        where,
        orderBy: { paidAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { transaction: { include: { bill: true } } },
      }),
      this.prisma.receipt.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(userId: string, id: string) {
    const receipt = await this.prisma.receipt.findFirst({
      where: { id, userId },
      include: { transaction: { include: { bill: true } } },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }
}
