import {
  Controller,
  Post,
  Req,
  Headers,
  HttpCode,
  Logger,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';

@Controller('webhooks')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(private readonly paymentsService: PaymentsService) {}

  // ── POST /webhooks/razorpay ─────────────────────────────────
  // Public endpoint (no JWT required). Razorpay sends webhook events here.
  // Must always return 200 to prevent retries.

  @Public()
  @Post('razorpay')
  @HttpCode(200)
  async handleRazorpayWebhook(
    @Req() req: FastifyRequest,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    try {
      // Fastify provides raw body as a string when content-type is application/json
      // The body is already parsed, so we need the raw body for HMAC verification.
      // Fastify stores the raw body in req.rawBody (if configured) or we serialize req.body.
      const rawBody =
        typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body);

      if (!signature) {
        this.logger.warn('Razorpay webhook received without signature header');
        return { status: 'missing_signature' };
      }

      const result = await this.paymentsService.handleWebhook(
        rawBody,
        signature,
      );

      return result;
    } catch (error: any) {
      // Always return 200 to avoid Razorpay retrying on errors
      this.logger.error(
        `Webhook processing error: ${error.message}`,
        error.stack,
      );
      return { status: 'error' };
    }
  }
}
