import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import axios from 'axios';
import {
  NotificationChannel,
  NotificationType,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    const host = config.get('SMTP_HOST');
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(config.get('SMTP_PORT') || 587),
        auth: {
          user: config.get('SMTP_USER'),
          pass: config.get('SMTP_PASS'),
        },
      });
    }
  }

  async createInApp(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    metadata?: Prisma.InputJsonValue,
  ) {
    return this.prisma.notification.create({
      data: {
        userId,
        type,
        channel: NotificationChannel.IN_APP,
        title,
        message,
        metadata,
        sentAt: new Date(),
      },
    });
  }

  async notifyUser(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;

    await this.createInApp(userId, type, title, message);

    if (user.notifyEmail) {
      await this.sendEmail(user.email, title, message);
    }
    if (user.notifySms && user.phone) {
      await this.sendSms(user.phone, message);
    }
    if (user.notifyTelegram && user.telegramChatId) {
      await this.sendTelegram(user.telegramChatId, message);
    }
  }

  async sendEmail(to: string, subject: string, text: string) {
    if (!this.transporter) {
      this.logger.log(`[EMAIL MOCK] To: ${to} | ${subject}`);
      return;
    }
    await this.transporter.sendMail({
      from: this.config.get('SMTP_FROM'),
      to,
      subject,
      text,
    });
  }

  async sendSms(phone: string, message: string) {
    const apiUrl = this.config.get('SMS_API_URL');
    if (!apiUrl) {
      this.logger.log(`[SMS MOCK] ${phone}: ${message}`);
      return;
    }
    await axios.post(
      apiUrl,
      { phone, message },
      { headers: { Authorization: `Bearer ${this.config.get('SMS_API_KEY')}` } },
    );
  }

  async sendTelegram(chatId: string, message: string) {
    const token = this.config.get('TELEGRAM_BOT_TOKEN');
    if (!token) return;
    await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      { chat_id: chatId, text: message },
    );
  }

  async findAll(userId: string, unreadOnly?: boolean) {
    return this.prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { read: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(userId: string, id: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
  }
}
