import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import Razorpay from 'razorpay';

@Injectable()
export class RazorpayService implements OnModuleInit {
  private readonly logger = new Logger(RazorpayService.name);
  private razorpay: Razorpay | null = null;
  private keySecret: string;
  private webhookSecret: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const keyId = this.configService.get<string>('razorpay.keyId') || '';
    this.keySecret = this.configService.get<string>('razorpay.keySecret') || '';
    this.webhookSecret = this.configService.get<string>('razorpay.webhookSecret') || '';

    if (!keyId || !this.keySecret || keyId.includes('YOUR_KEY')) {
      this.logger.warn(
        'Razorpay credentials not configured. Payment operations will fail.',
      );
      return;
    }

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: this.keySecret,
    });

    this.logger.log('Razorpay client initialized');
  }

  // ── Create Order ──────────────────────────────────────────────

  async createOrder(
    amount: number,
    currency: string,
    receipt: string,
    notes?: Record<string, string>,
  ) {
    if (!this.razorpay) {
      throw new InternalServerErrorException(
        'Payment service not configured. Please contact support.',
      );
    }
    try {
      const order = await this.razorpay.orders.create({
        amount: Math.round(amount * 100), // Razorpay expects amount in paise
        currency,
        receipt,
        notes: notes || {},
      });

      this.logger.log(
        `Razorpay order created: orderId=${order.id} amount=${amount} receipt=${receipt}`,
      );

      return order;
    } catch (error: any) {
      this.logger.error(
        `Failed to create Razorpay order: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to initiate payment. Please try again.',
      );
    }
  }

  // ── Verify Payment Signature ──────────────────────────────────

  verifyPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean {
    const body = `${orderId}|${paymentId}`;
    const expectedSignature = createHmac('sha256', this.keySecret)
      .update(body)
      .digest('hex');

    return expectedSignature === signature;
  }

  // ── Verify Webhook Signature ──────────────────────────────────

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    if (!this.webhookSecret) {
      this.logger.error('Webhook secret not configured');
      return false;
    }

    const expectedSignature = createHmac('sha256', this.webhookSecret)
      .update(rawBody)
      .digest('hex');

    return expectedSignature === signature;
  }

  // ── Fetch Payment Details ─────────────────────────────────────

  async fetchPayment(paymentId: string) {
    if (!this.razorpay) {
      throw new InternalServerErrorException(
        'Payment service not configured.',
      );
    }
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return payment;
    } catch (error: any) {
      this.logger.error(
        `Failed to fetch Razorpay payment ${paymentId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to fetch payment details.',
      );
    }
  }
}
