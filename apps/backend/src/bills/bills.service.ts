import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, BillCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBillDto, UpdateBillDto } from './dto/bill.dto';
import { addFrequency } from '@telebirr/utils';
import { BillFrequency } from '@prisma/client';

@Injectable()
export class BillsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateBillDto) {
    const dueDate = new Date(dto.dueDate);
    return this.prisma.bill.create({
      data: {
        userId,
        name: dto.name,
        category: dto.category,
        serviceProvider: dto.serviceProvider,
        accountNumber: dto.accountNumber,
        amount: dto.amount,
        currency: dto.currency || 'ETB',
        dueDate,
        nextDueDate: dueDate,
        frequency: dto.frequency,
        autoPayEnabled: dto.autoPayEnabled ?? false,
        reminderDays: dto.reminderDays ?? 3,
        notes: dto.notes,
      },
    });
  }

  async findAll(
    userId: string,
    filters: {
      category?: BillCategory;
      search?: string;
      sortBy?: string;
      status?: 'upcoming' | 'overdue' | 'paid';
    },
  ) {
    const where: Prisma.BillWhereInput = { userId };

    if (filters.category) where.category = filters.category;
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { serviceProvider: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filters.status === 'overdue') {
      where.nextDueDate = { lt: today };
      where.paused = false;
    } else if (filters.status === 'upcoming') {
      where.nextDueDate = { gte: today };
    }

    const orderBy: Prisma.BillOrderByWithRelationInput =
      filters.sortBy === 'amount'
        ? { amount: 'desc' }
        : { nextDueDate: 'asc' };

    return this.prisma.bill.findMany({ where, orderBy });
  }

  async findOne(userId: string, id: string) {
    const bill = await this.prisma.bill.findFirst({ where: { id, userId } });
    if (!bill) throw new NotFoundException('Bill not found');
    return bill;
  }

  async update(userId: string, id: string, dto: UpdateBillDto) {
    await this.findOne(userId, id);
    const data: Prisma.BillUpdateInput = { ...dto };
    if (dto.dueDate) {
      const dueDate = new Date(dto.dueDate);
      data.dueDate = dueDate;
      data.nextDueDate = dueDate;
    }
    if (dto.amount !== undefined) data.amount = dto.amount;
    return this.prisma.bill.update({ where: { id }, data });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    return this.prisma.bill.delete({ where: { id } });
  }

  async toggleAutoPay(userId: string, id: string, enabled: boolean) {
    await this.findOne(userId, id);
    return this.prisma.bill.update({
      where: { id },
      data: { autoPayEnabled: enabled },
    });
  }

  async pause(userId: string, id: string, paused: boolean) {
    await this.findOne(userId, id);
    return this.prisma.bill.update({ where: { id }, data: { paused } });
  }

  async getDashboardStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [upcoming, overdue, paidThisMonth, autoCount, bills] =
      await Promise.all([
        this.prisma.bill.count({
          where: {
            userId,
            paused: false,
            nextDueDate: { gte: today },
          },
        }),
        this.prisma.bill.count({
          where: { userId, paused: false, nextDueDate: { lt: today } },
        }),
        this.prisma.transaction.count({
          where: {
            userId,
            status: 'SUCCESS',
            paidAt: { gte: monthStart },
          },
        }),
        this.prisma.bill.count({
          where: { userId, autoPayEnabled: true, paused: false },
        }),
        this.prisma.bill.findMany({ where: { userId } }),
      ]);

    const monthlySpending = await this.prisma.transaction.aggregate({
      where: {
        userId,
        status: 'SUCCESS',
        paidAt: { gte: monthStart },
      },
      _sum: { amount: true },
    });

    return {
      upcomingBills: upcoming,
      overdueBills: overdue,
      paidThisMonth,
      monthlySpending: Number(monthlySpending._sum.amount || 0),
      autoPaymentsCount: autoCount,
      totalBills: bills.length,
      currency: 'ETB',
    };
  }

  advanceNextDueDate(billId: string, frequency: BillFrequency, current: Date) {
    const next = addFrequency(current, frequency as never);
    return this.prisma.bill.update({
      where: { id: billId },
      data: { nextDueDate: next, dueDate: next },
    });
  }
}
