import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { TdsService } from '../tds/tds.service';
import { AdminUsersService } from './admin-users.service';
import { AdminGetTransactionsDto } from './dto/admin-get-transactions.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class AdminFinanceService {
  private readonly logger = new Logger(AdminFinanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly tdsService: TdsService,
    private readonly adminUsersService: AdminUsersService,
  ) {}

  // ── Financial Summary ───────────────────────────────────────

  async getFinancialSummary() {
    const [
      totalDeposits,
      totalWithdrawals,
      totalEntryFees,
      totalTdsCollected,
      totalPrizeCredits,
    ] = await Promise.all([
      // Total Deposits (completed)
      this.prisma.transaction.aggregate({
        where: { type: 'deposit', status: 'completed' },
        _sum: { amount: true },
      }),
      // Total Withdrawals (completed)
      this.prisma.transaction.aggregate({
        where: { type: 'withdrawal', status: 'completed' },
        _sum: { amount: true },
      }),
      // Total Entry Fees (completed)
      this.prisma.transaction.aggregate({
        where: { type: 'entry_fee', status: 'completed' },
        _sum: { amount: true },
      }),
      // Total TDS Collected
      this.prisma.transaction.aggregate({
        where: { status: 'completed' },
        _sum: { tdsAmount: true },
      }),
      // Total Prize Credits (completed)
      this.prisma.transaction.aggregate({
        where: { type: 'prize_credit', status: 'completed' },
        _sum: { amount: true },
      }),
    ]);

    const deposits = Number(totalDeposits._sum.amount || 0);
    const withdrawals = Number(totalWithdrawals._sum.amount || 0);
    const entryFees = Number(totalEntryFees._sum.amount || 0);
    const tds = Number(totalTdsCollected._sum.tdsAmount || 0);
    const prizeCredits = Number(totalPrizeCredits._sum.amount || 0);
    const platformRevenue = entryFees - prizeCredits;

    // Pending withdrawals count
    const pendingWithdrawalsCount = await this.prisma.transaction.count({
      where: { type: 'withdrawal', status: 'pending' },
    });

    const pendingWithdrawalsAmount = await this.prisma.transaction.aggregate({
      where: { type: 'withdrawal', status: 'pending' },
      _sum: { amount: true },
    });

    return {
      totalDeposits: deposits,
      totalWithdrawals: withdrawals,
      totalEntryFees: entryFees,
      totalTdsCollected: tds,
      totalPrizeCredits: prizeCredits,
      platformRevenue,
      pendingWithdrawals: {
        count: pendingWithdrawalsCount,
        amount: Number(pendingWithdrawalsAmount._sum.amount || 0),
      },
    };
  }

  // ── All Transactions (Paginated + Filterable) ───────────────

  async getTransactions(query: AdminGetTransactionsDto) {
    const { page = 1, limit = 20, type, status, startDate, endDate, userId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {};

    if (type) {
      where.type = type;
    }

    if (status) {
      where.status = status;
    }

    if (userId) {
      where.userId = userId;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              phone: true,
              displayName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Pending Withdrawals ─────────────────────────────────────

  async getPendingWithdrawals(query: PaginationDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {
      type: 'withdrawal',
      status: 'pending',
    };

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              phone: true,
              displayName: true,
              kycStatus: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' }, // oldest first (FIFO)
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ── Approve Withdrawal ──────────────────────────────────────

  async approveWithdrawal(adminId: string, txnId: string, req?: any) {
    // 1. Fetch the transaction
    const transaction = await this.prisma.transaction.findFirst({
      where: { id: txnId, type: 'withdrawal', status: 'pending' },
    });

    if (!transaction) {
      throw new NotFoundException('Pending withdrawal transaction not found');
    }

    // 2. Calculate TDS via TdsService
    const tdsResult = await this.tdsService.calculateTds(
      transaction.userId,
      Number(transaction.amount),
    );

    // 3. If TDS applies, update the transaction with TDS amount before approval
    if (tdsResult.tdsOnWithdrawal > 0) {
      await this.prisma.transaction.update({
        where: { id: txnId },
        data: {
          tdsAmount: new Prisma.Decimal(tdsResult.tdsOnWithdrawal),
          metadata: {
            ...(transaction.metadata as object),
            tdsRate: 0.3,
            tdsCalculatedAt: new Date().toISOString(),
            netAmount: tdsResult.withdrawalAfterTds,
            financialYear: tdsResult.financialYear,
          },
        },
      });

      this.logger.log(
        `TDS of Rs.${tdsResult.tdsOnWithdrawal} applied to withdrawal ${txnId} for user ${transaction.userId}`,
      );
    }

    // 4. Process the approval via WalletService
    const result = await this.walletService.processWithdrawalApproval(
      txnId,
      true,
      adminId,
    );

    // 5. Create audit log
    await this.adminUsersService.createAuditLog(
      adminId,
      'withdrawal_approve',
      'Transaction',
      txnId,
      {
        userId: transaction.userId,
        amount: Number(transaction.amount),
        tdsOnWithdrawal: tdsResult.tdsOnWithdrawal,
        withdrawalAfterTds: tdsResult.withdrawalAfterTds,
        financialYear: tdsResult.financialYear,
      },
      req,
    );

    this.logger.log(
      `Admin ${adminId} approved withdrawal ${txnId}: amount=${transaction.amount}, tds=${tdsResult.tdsOnWithdrawal}`,
    );

    return {
      transaction: result,
      tds: tdsResult,
    };
  }

  // ── Reject Withdrawal ───────────────────────────────────────

  async rejectWithdrawal(adminId: string, txnId: string, reason: string, req?: any) {
    // 1. Fetch the transaction
    const transaction = await this.prisma.transaction.findFirst({
      where: { id: txnId, type: 'withdrawal', status: 'pending' },
    });

    if (!transaction) {
      throw new NotFoundException('Pending withdrawal transaction not found');
    }

    // 2. Add rejection reason to metadata before processing
    await this.prisma.transaction.update({
      where: { id: txnId },
      data: {
        metadata: {
          ...(transaction.metadata as object),
          rejectionReason: reason,
        },
      },
    });

    // 3. Process the rejection via WalletService (releases locked funds)
    const result = await this.walletService.processWithdrawalApproval(
      txnId,
      false,
      adminId,
    );

    // 4. Create audit log
    await this.adminUsersService.createAuditLog(
      adminId,
      'withdrawal_reject',
      'Transaction',
      txnId,
      {
        userId: transaction.userId,
        amount: Number(transaction.amount),
        reason,
      },
      req,
    );

    this.logger.log(
      `Admin ${adminId} rejected withdrawal ${txnId}: reason="${reason}"`,
    );

    return result;
  }
}
