import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async logSystem(
    level: string,
    message: string,
    context?: Record<string, unknown>,
    userId?: string,
  ) {
    return this.systemLog.create({
      data: {
        level,
        message,
        context: context as Prisma.InputJsonValue | undefined,
        userId,
      },
    });
  }
}
