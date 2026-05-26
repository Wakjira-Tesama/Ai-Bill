import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';
import { normalizeTelebirrPhone } from '@telebirr/utils';

export interface TelebirrPaymentRequest {
  amount: number;
  currency: string;
  accountNumber: string;
  serviceProvider: string;
  idempotencyKey: string;
  userTelebirrId?: string;
  payerPhone?: string;
  billName?: string;
}

export interface TelebirrPaymentResult {
  success: boolean;
  transactionId?: string;
  reference?: string;
  message?: string;
  checkoutUrl?: string;
  requiresUserAction?: boolean;
  raw?: unknown;
}

type FabricClient = {
  checkout: (input: {
    title: string;
    amount: string;
    merchOrderId?: string;
    callbackInfo?: string;
  }) => Promise<string | void>;
  queryOrder: (merchOrderId: string) => Promise<unknown>;
};

@Injectable()
export class TelebirrService {
  private readonly logger = new Logger(TelebirrService.name);
  private readonly mock: boolean;
  private fabricClient: FabricClient | null = null;

  constructor(private config: ConfigService) {
    this.mock = this.config.get('TELEBIRR_MOCK') !== 'false';
    if (!this.mock && this.isFabricConfigured()) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { C2B } = require('telebirr-nodejs');
        this.fabricClient = new C2B({
          mode: (this.config.get('TELEBIRR_MODE') || 'sandbox') as
            | 'sandbox'
            | 'production'
            | 'simulate',
          appId: this.config.get('TELEBIRR_FABRIC_APP_ID')!,
          appSecret: this.config.get('TELEBIRR_FABRIC_APP_SECRET')!,
          merchantAppId: this.config.get('TELEBIRR_MERCHANT_APP_ID')!,
          merchantCode: this.config.get('TELEBIRR_MERCHANT_CODE')!,
          privateKey: this.config.get('TELEBIRR_PRIVATE_KEY')!.replace(
            /\\n/g,
            '\n',
          ),
          notifyUrl: this.config.get('TELEBIRR_NOTIFY_URL')!,
          redirectUrl: this.config.get('TELEBIRR_REDIRECT_URL')!,
          http: this.config.get('TELEBIRR_MODE') === 'simulate',
        });
        this.logger.log('Telebirr Fabric C2B client initialized');
      } catch (err) {
        this.logger.error('Failed to init Telebirr Fabric client', err);
      }
    }
  }

  isFabricConfigured(): boolean {
    return !!(
      this.config.get('TELEBIRR_FABRIC_APP_ID') &&
      this.config.get('TELEBIRR_FABRIC_APP_SECRET') &&
      this.config.get('TELEBIRR_MERCHANT_APP_ID') &&
      this.config.get('TELEBIRR_MERCHANT_CODE') &&
      this.config.get('TELEBIRR_PRIVATE_KEY') &&
      this.config.get('TELEBIRR_NOTIFY_URL') &&
      this.config.get('TELEBIRR_REDIRECT_URL')
    );
  }

  getIntegrationStatus() {
    return {
      mock: this.mock,
      fabricConfigured: this.isFabricConfigured(),
      fabricActive: !this.mock && !!this.fabricClient,
      mode: this.config.get('TELEBIRR_MODE') || 'sandbox',
      message: this.mock
        ? 'Mock mode — no real money is moved. Link your Telebirr phone in Settings.'
        : this.fabricClient
          ? 'Real Telebirr Fabric checkout is enabled.'
          : 'Set TELEBIRR_FABRIC_* credentials from Ethio Telecom Developer Portal.',
    };
  }

  linkPhone(phone: string): { telebirrPhone: string; telebirrAccountId: string } {
    const telebirrPhone = normalizeTelebirrPhone(phone);
    return {
      telebirrPhone,
      telebirrAccountId: telebirrPhone.replace('+', ''),
    };
  }

  async getBalance(
    telebirrAccountId?: string,
    payerPhone?: string,
  ): Promise<number> {
    if (this.mock) {
      this.logger.log(
        `[MOCK] Balance check for ${payerPhone || telebirrAccountId || 'unknown'}`,
      );
      return 10000;
    }
    throw new BadRequestException(
      'Live Telebirr wallet balance is not available via merchant API. Check balance in the Telebirr app.',
    );
  }

  /** Real payment: returns checkout URL — user pays in Telebirr app (e.g. 0987269592). */
  async createCheckout(req: TelebirrPaymentRequest): Promise<TelebirrPaymentResult> {
    if (this.mock) {
      return this.executePayment(req);
    }

    if (!this.fabricClient) {
      return {
        success: false,
        message:
          'Telebirr merchant credentials missing. Register at developerportal.ethiotelebirr.et',
      };
    }

    const amount = req.amount.toFixed(2);
    const title = req.billName || req.serviceProvider;
    const callbackInfo = req.payerPhone
      ? `payer:${normalizeTelebirrPhone(req.payerPhone)}`
      : undefined;

    const checkoutUrl = await this.fabricClient.checkout({
      merchOrderId: req.idempotencyKey,
      title: title.slice(0, 64),
      amount,
      callbackInfo,
    });

    if (!checkoutUrl || typeof checkoutUrl !== 'string') {
      return { success: false, message: 'Failed to create Telebirr checkout' };
    }

    return {
      success: false,
      requiresUserAction: true,
      checkoutUrl,
      reference: req.idempotencyKey,
      message:
        'Open the checkout URL in your browser or Telebirr app to complete payment.',
    };
  }

  async executePayment(req: TelebirrPaymentRequest): Promise<TelebirrPaymentResult> {
    if (!this.mock) {
      return this.createCheckout(req);
    }

    await this.simulateDelay();
    const txnId = `TB${Date.now()}${Math.floor(Math.random() * 1000)}`;
    this.logger.log(
      `[MOCK] Payment ${txnId} | ${req.amount} ${req.currency} | payer ${req.payerPhone || req.userTelebirrId || 'n/a'} -> ${req.accountNumber}`,
    );
    return {
      success: true,
      transactionId: txnId,
      reference: req.idempotencyKey,
      message: 'Payment successful (mock — no real charge)',
    };
  }

  async verifyTransaction(transactionId: string): Promise<boolean> {
    if (this.mock) return true;

    if (this.fabricClient) {
      const result = await this.fabricClient.queryOrder(transactionId);
      const status = (result as { biz_content?: { order_status?: string } })
        ?.biz_content?.order_status;
      return status === 'PAY_SUCCESS';
    }

    const response = await this.request('GET', `/payment/verify/${transactionId}`);
    return response.data?.status === 'SUCCESS';
  }

  validateWebhookSignature(
    body: Record<string, unknown>,
    signature: string,
  ): boolean {
    const secret = this.config.get('TELEBIRR_WEBHOOK_SECRET') || '';
    const expected = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(body))
      .digest('hex');
    try {
      const a = Buffer.from(signature);
      const b = Buffer.from(expected);
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  private signPayload(payload: Record<string, unknown>): string {
    const key = this.config.get('TELEBIRR_APP_KEY') || '';
    const sorted = Object.keys(payload)
      .sort()
      .map((k) => `${k}=${payload[k]}`)
      .join('&');
    return crypto.createHmac('sha256', key).update(sorted).digest('hex');
  }

  private async request(
    method: string,
    path: string,
    data?: Record<string, unknown>,
  ) {
    const baseUrl = this.config.get('TELEBIRR_API_URL');
    return axios({
      method,
      url: `${baseUrl}${path}`,
      data: method !== 'GET' ? data : undefined,
      params: method === 'GET' ? data : undefined,
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': this.config.get('TELEBIRR_APP_ID'),
      },
      timeout: 30000,
    });
  }

  private simulateDelay() {
    return new Promise((r) => setTimeout(r, 500));
  }
}
