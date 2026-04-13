import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';
import { GetTransactionsDto } from './dto/get-transactions.dto';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Get Balance ──────────────────────────────────────────────

  async getBalance(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      select: {
        id: true,
        balance: true,
        lockedBalance: true,
        totalDeposited: true,
        totalWithdrawn: true,
        totalWon: true,
        totalFeesPaid: true,
        currency: true,
      },
    });

    if (!wallet) {
      // Auto-create wallet on first access
      const newWallet = await this.prisma.wallet.create({
        data: { userId },
        select: {
          id: true,
          balance: true,
          lockedBalance: true,
          totalDeposited: true,
          totalWithdrawn: true,
          totalWon: true,
          totalFeesPaid: true,
          currency: true,
        },
      });
      return newWallet;
    }

    return wallet;
  }

  // ── Get Transactions (Paginated) ────────────────────────────

  async getTransactions(userId: string, query: GetTransactionsDto) {
    const { page = 1, limit = 20, type, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = { userId };
    if (type) where.type = type;
    if (status) where.status = status;

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          type: true,
          amount: true,
          balanceBefore: true,
          balanceAfter: true,
          status: true,
          gateway: true,
          gatewayOrderId: true,
          tdsAmount: true,
          referenceId: true,
          createdAt: true,
        },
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

  // ── Get Single Transaction ──────────────────────────────────

  async getTransactionById(userId: string, txnId: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: { id: txnId, userId },
      select: {
        id: true,
        type: true,
        amount: true,
        balanceBefore: true,
        balanceAfter: true,
        status: true,
        gateway: true,
        gatewayTxnId: true,
        gatewayOrderId: true,
        gatewayStatus: true,
        tdsAmount: true,
        gstAmount: true,
        referenceId: true,
        tournamentId: true,
        metadata: true,
        createdAt: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  // ── Credit Deposit (ACID) ───────────────────────────────────

  async creditDeposit(
    userId: string,
    amount: number,
    referenceId: string,
    gateway: string,
    gatewayTxnId: string,
    gatewayOrderId: string,
  ) {
    // Idempotency check: if referenceId already processed, return existing
    const existing = await this.prisma.transaction.findFirst({
      where: { referenceId, type: 'deposit', status: 'completed' },
    });
    if (existing) {
      this.logger.warn(
        `Idempotent deposit skip: referenceId=${referenceId} already completed as txn=${existing.id}`,
      );
      return existing;
    }

    return this.prisma.$transaction(
      async (tx) => {
        // 1. Lock the wallet row by reading with Serializable isolation
        const wallet = await tx.wallet.findFirst({
          where: { userId },
          select: {
            id: true,
            balance: true,
            totalDeposited: true,
          },
        });

        if (!wallet) {
          throw new NotFoundException('Wallet not found. Please contact support.');
        }

        const balanceBefore = wallet.balance;
        const depositAmount = new Prisma.Decimal(amount);
        const balanceAfter = wallet.balance.add(depositAmount);

        // 2. Create completed deposit transaction
        const transaction = await tx.transaction.create({
          data: {
            walletId: wallet.id,
            userId,
            type: 'deposit',
            amount: depositAmount,
            balanceBefore,
            balanceAfter,
            referenceId,
            gateway,
            gatewayTxnId,
            gatewayOrderId,
            gatewayStatus: 'captured',
            status: 'completed',
            metadata: {},
          },
        });

        // 3. Update wallet balance and totalDeposited
        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: balanceAfter,
            totalDeposited: wallet.totalDeposited.add(depositAmount),
          },
        });

        this.logger.log(
          `Deposit credited: user=${userId} amount=${amount} txn=${transaction.id}`,
        );

        return transaction;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  // ── Create Withdrawal Request ───────────────────────────────

  async createWithdrawal(userId: string, amount: number) {
    // 1. Check KYC status
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { kycStatus: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.kycStatus !== 'verified') {
      throw new ForbiddenException(
        'KYC verification is required before making withdrawals. Please complete your KYC.',
      );
    }

    // 2. Use serializable transaction to check and lock balance
    return this.prisma.$transaction(
      async (tx) => {
        const wallet = await tx.wallet.findFirst({
          where: { userId },
          select: {
            id: true,
            balance: true,
            lockedBalance: true,
          },
        });

        if (!wallet) {
          throw new NotFoundException('Wallet not found');
        }

        const withdrawalAmount = new Prisma.Decimal(amount);
        const availableBalance = wallet.balance.sub(wallet.lockedBalance);

        if (availableBalance.lessThan(withdrawalAmount)) {
          throw new BadRequestException(
            `Insufficient balance. Available: Rs.${availableBalance.toFixed(2)}, Requested: Rs.${withdrawalAmount.toFixed(2)}`,
          );
        }

        // 3. Create pending withdrawal transaction (do NOT deduct balance yet)
        const transaction = await tx.transaction.create({
          data: {
            walletId: wallet.id,
            userId,
            type: 'withdrawal',
            amount: withdrawalAmount,
            balanceBefore: wallet.balance,
            balanceAfter: wallet.balance, // Balance unchanged until approved
            status: 'pending',
            metadata: {},
          },
        });

        // 4. Lock the amount to prevent double-spend
        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            lockedBalance: wallet.lockedBalance.add(withdrawalAmount),
          },
        });

        this.logger.log(
          `Withdrawal requested: user=${userId} amount=${amount} txn=${transaction.id}`,
        );

        return {
          id: transaction.id,
          amount: transaction.amount,
          status: transaction.status,
          createdAt: transaction.createdAt,
          message: 'Withdrawal request submitted. It will be processed within 24-48 hours.',
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  // ── Process Withdrawal Approval (Admin) ─────────────────────

  async processWithdrawalApproval(
    txnId: string,
    approved: boolean,
    adminId: string,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        // 1. Fetch the transaction
        const transaction = await tx.transaction.findFirst({
          where: { id: txnId, type: 'withdrawal', status: 'pending' },
        });

        if (!transaction) {
          throw new NotFoundException(
            'Pending withdrawal transaction not found',
          );
        }

        // 2. Fetch wallet
        const wallet = await tx.wallet.findFirst({
          where: { id: transaction.walletId },
          select: {
            id: true,
            balance: true,
            lockedBalance: true,
            totalWithdrawn: true,
          },
        });

        if (!wallet) {
          throw new NotFoundException('Wallet not found');
        }

        if (approved) {
          // 3a. Approved: deduct balance, unlock locked amount, mark completed
          const newBalance = wallet.balance.sub(transaction.amount);
          const newLocked = wallet.lockedBalance.sub(transaction.amount);

          await tx.wallet.update({
            where: { id: wallet.id },
            data: {
              balance: newBalance,
              lockedBalance: newLocked.lessThan(new Prisma.Decimal(0))
                ? new Prisma.Decimal(0)
                : newLocked,
              totalWithdrawn: wallet.totalWithdrawn.add(transaction.amount),
            },
          });

          const updated = await tx.transaction.update({
            where: { id: txnId },
            data: {
              status: 'completed',
              balanceAfter: newBalance,
              metadata: {
                ...(transaction.metadata as object),
                approvedBy: adminId,
                approvedAt: new Date().toISOString(),
              },
            },
          });

          this.logger.log(
            `Withdrawal approved: txn=${txnId} amount=${transaction.amount} admin=${adminId}`,
          );

          return updated;
        } else {
          // 3b. Rejected: unlock locked amount, mark rejected
          const newLocked = wallet.lockedBalance.sub(transaction.amount);

          await tx.wallet.update({
            where: { id: wallet.id },
            data: {
              lockedBalance: newLocked.lessThan(new Prisma.Decimal(0))
                ? new Prisma.Decimal(0)
                : newLocked,
            },
          });

          const updated = await tx.transaction.update({
            where: { id: txnId },
            data: {
              status: 'rejected',
              metadata: {
                ...(transaction.metadata as object),
                rejectedBy: adminId,
                rejectedAt: new Date().toISOString(),
              },
            },
          });

          this.logger.log(
            `Withdrawal rejected: txn=${txnId} amount=${transaction.amount} admin=${adminId}`,
          );

          return updated;
        }
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  // ── Ensure Wallet Exists ────────────────────────────────────

  async ensureWallet(userId: string) {
    let wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      wallet = await this.prisma.wallet.create({
        data: { userId },
      });
    }

    return wallet;
  }
}
