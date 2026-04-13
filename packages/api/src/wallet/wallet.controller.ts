import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Inject,
  ParseUUIDPipe,
  forwardRef,
} from '@nestjs/common';
import { WalletService } from './wallet.service';
import { PaymentsService } from '../payments/payments.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GetTransactionsDto } from './dto/get-transactions.dto';
import { DepositDto } from './dto/deposit.dto';
import { VerifyDepositDto } from './dto/verify-deposit.dto';
import { WithdrawDto } from './dto/withdraw.dto';

@Controller('wallet')
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    @Inject(forwardRef(() => PaymentsService))
    private readonly paymentsService: PaymentsService,
  ) {}

  // ── GET /wallet/balance ─────────────────────────────────────

  @Get('balance')
  getBalance(@CurrentUser('userId') userId: string) {
    return this.walletService.getBalance(userId);
  }

  // ── GET /wallet/transactions ────────────────────────────────

  @Get('transactions')
  getTransactions(
    @CurrentUser('userId') userId: string,
    @Query() query: GetTransactionsDto,
  ) {
    return this.walletService.getTransactions(userId, query);
  }

  // ── GET /wallet/transactions/:id ────────────────────────────

  @Get('transactions/:id')
  getTransactionById(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.walletService.getTransactionById(userId, id);
  }

  // ── POST /wallet/deposit ────────────────────────────────────

  @Post('deposit')
  initiateDeposit(
    @CurrentUser('userId') userId: string,
    @Body() dto: DepositDto,
  ) {
    return this.paymentsService.initiateDeposit(userId, dto.amount);
  }

  // ── POST /wallet/deposit/verify ─────────────────────────────

  @Post('deposit/verify')
  verifyDeposit(
    @CurrentUser('userId') userId: string,
    @Body() dto: VerifyDepositDto,
  ) {
    return this.paymentsService.verifyDeposit(
      userId,
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
  }

  // ── POST /wallet/withdraw ──────────────────────────────────

  @Post('withdraw')
  requestWithdrawal(
    @CurrentUser('userId') userId: string,
    @Body() dto: WithdrawDto,
  ) {
    return this.walletService.createWithdrawal(userId, dto.amount);
  }

  // ── GET /wallet/withdraw/status/:id ────────────────────────

  @Get('withdraw/status/:id')
  getWithdrawalStatus(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.walletService.getTransactionById(userId, id);
  }
}
