import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
  Logger,
  forwardRef,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { RazorpayService } from './razorpay.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => WalletService))
    private readonly walletService: WalletService,
    private readonly razorpayService: RazorpayService,
  ) {}

  // ── Initiate Deposit ────────────────────────────────────────

  async initiateDeposit(userId: string, amount: number) {
    // 1. Ensure wallet exists
    const wallet = await this.walletService.ensureWallet(userId);

    // 2. Generate a unique reference ID for idempotency
    const referenceId = `dep_${uuidv4()}`;

    // 3. Create Razorpay order
    const order = await this.razorpayService.createOrder(
      amount,
      'INR',
      referenceId,
      { userId, walletId: wallet.id },
    );

    // 4. Create pending deposit transaction in DB
    const transaction = await this.prisma.transaction.create({
      data: {
        walletId: wallet.id,
        userId,
        type: 'deposit',
        amount: new Prisma.Decimal(amount),
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance, // Unchanged until confirmed
        referenceId,
        gateway: 'razorpay',
        gatewayOrderId: order.id,
        gatewayStatus: 'created',
        status: 'pending',
        metadata: {
          razorpayOrderId: order.id,
          amountPaise: order.amount,
          currency: order.currency,
        },
      },
    });

    this.logger.log(
      `Deposit initiated: user=${userId} amount=${amount} orderId=${order.id} txn=${transaction.id}`,
    );

    // 5. Return order details for client-side Razorpay checkout
    return {
      transactionId: transaction.id,
      orderId: order.id,
      amount: order.amount, // in paise
      currency: order.currency,
      referenceId,
    };
  }

  // ── Verify Deposit (Client Callback) ────────────────────────

  async verifyDeposit(
    userId: string,
    orderId: string,
    paymentId: string,
    signature: string,
  ) {
    // 1. Find the pending transaction
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        gatewayOrderId: orderId,
        userId,
        type: 'deposit',
      },
    });

    if (!transaction) {
      throw new NotFoundException('Deposit transaction not found');
    }

    // Idempotency: if already completed, return success
    if (transaction.status === 'completed') {
      this.logger.warn(
        `Deposit already completed: orderId=${orderId} txn=${transaction.id}`,
      );
      return {
        success: true,
        transactionId: transaction.id,
        message: 'Deposit already processed',
      };
    }

    // 2. Verify payment signature
    const isValid = this.razorpayService.verifyPaymentSignature(
      orderId,
      paymentId,
      signature,
    );

    if (!isValid) {
      this.logger.warn(
        `Invalid payment signature: orderId=${orderId} paymentId=${paymentId} user=${userId}`,
      );
      throw new BadRequestException('Payment verification failed. Invalid signature.');
    }

    // 3. Credit wallet (idempotent via referenceId check inside creditDeposit)
    const creditedTxn = await this.walletService.creditDeposit(
      userId,
      Number(transaction.amount),
      transaction.referenceId!,
      'razorpay',
      paymentId,
      orderId,
    );

    this.logger.log(
      `Deposit verified via client callback: orderId=${orderId} paymentId=${paymentId} txn=${creditedTxn.id}`,
    );

    return {
      success: true,
      transactionId: creditedTxn.id,
      amount: creditedTxn.amount,
      balanceAfter: creditedTxn.balanceAfter,
    };
  }

  // ── Handle Razorpay Webhook ─────────────────────────────────

  async handleWebhook(rawBody: string, signature: string) {
    // 1. Verify webhook signature
    const isValid = this.razorpayService.verifyWebhookSignature(
      rawBody,
      signature,
    );

    if (!isValid) {
      this.logger.warn('Invalid webhook signature received');
      return { status: 'invalid_signature' };
    }

    // 2. Parse the event payload
    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      this.logger.error('Failed to parse webhook payload');
      return { status: 'parse_error' };
    }

    const eventType = event?.event;
    this.logger.log(`Webhook received: event=${eventType}`);

    // 3. Handle payment.captured event (authoritative deposit path)
    if (eventType === 'payment.captured') {
      return this.handlePaymentCaptured(event);
    }

    // 4. Handle payment.failed event
    if (eventType === 'payment.failed') {
      return this.handlePaymentFailed(event);
    }

    this.logger.log(`Unhandled webhook event: ${eventType}`);
    return { status: 'event_ignored' };
  }

  // ── Private: Handle payment.captured ────────────────────────

  private async handlePaymentCaptured(event: any) {
    const payment = event?.payload?.payment?.entity;
    if (!payment) {
      this.logger.warn('payment.captured event missing payment entity');
      return { status: 'missing_payload' };
    }

    const orderId = payment.order_id;
    const paymentId = payment.id;
    const amountPaise = payment.amount;

    // Find the pending transaction by gatewayOrderId
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        gatewayOrderId: orderId,
        type: 'deposit',
      },
    });

    if (!transaction) {
      this.logger.warn(
        `Webhook: no transaction found for orderId=${orderId}`,
      );
      return { status: 'transaction_not_found' };
    }

    // Idempotency: if already completed, skip
    if (transaction.status === 'completed') {
      this.logger.log(
        `Webhook: deposit already completed for orderId=${orderId} txn=${transaction.id}`,
      );
      return { status: 'already_processed' };
    }

    // Credit the wallet (authoritative path)
    try {
      await this.walletService.creditDeposit(
        transaction.userId,
        amountPaise / 100, // Convert paise to rupees
        transaction.referenceId!,
        'razorpay',
        paymentId,
        orderId,
      );

      this.logger.log(
        `Webhook: deposit credited via payment.captured orderId=${orderId} paymentId=${paymentId}`,
      );
      return { status: 'processed' };
    } catch (error: any) {
      this.logger.error(
        `Webhook: failed to credit deposit for orderId=${orderId}: ${error.message}`,
        error.stack,
      );
      // Return 200 anyway to prevent Razorpay retries on transient errors
      return { status: 'processing_error' };
    }
  }

  // ── Private: Handle payment.failed ──────────────────────────

  private async handlePaymentFailed(event: any) {
    const payment = event?.payload?.payment?.entity;
    if (!payment) {
      return { status: 'missing_payload' };
    }

    const orderId = payment.order_id;

    // Mark transaction as failed
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        gatewayOrderId: orderId,
        type: 'deposit',
        status: 'pending',
      },
    });

    if (transaction) {
      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'failed',
          gatewayStatus: 'failed',
          metadata: {
            ...(transaction.metadata as object),
            failureReason: payment.error_description || 'Payment failed',
            failedAt: new Date().toISOString(),
          },
        },
      });

      this.logger.log(
        `Webhook: deposit marked failed for orderId=${orderId} txn=${transaction.id}`,
      );
    }

    return { status: 'processed' };
  }
}
