import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        telebirrPhone: true,
        minBalanceThreshold: true,
        notifyEmail: true,
        notifySms: true,
        notifyPush: true,
        notifyTelegram: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  async updateProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      telebirrPhone?: string;
      telebirrAccountId?: string;
      notifyEmail?: boolean;
      notifySms?: boolean;
      notifyPush?: boolean;
      notifyTelegram?: boolean;
      telegramChatId?: string;
    },
  ) {
    return this.prisma.user.update({ where: { id: userId }, data });
  }
}
