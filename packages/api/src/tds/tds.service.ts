import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { Prisma } from '@skillwin/db';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TdsService {
  private readonly logger = new Logger(TdsService.name);

  // TDS rate for online gaming net winnings as per Section 194BA
  private readonly TDS_RATE = 0.3; // 30%

  constructor(private readonly prisma: PrismaService) {}

  // ── Calculate TDS (Section 194BA) ───────────────────────────
  //
  // Indian TDS on online gaming winnings:
  // - Financial Year: April 1 to March 31
  // - Net winnings = total prize credits - total entry fees (in the FY)
  // - TDS rate = 30% on net winnings
  // - Tracks already-deducted TDS within the FY to avoid over-deduction

  async calculateTds(userId: string, withdrawalAmount: number) {
    const { fyStart, fyEnd } = this.getCurrentFinancialYear();

    // 1. Sum all prize_credit transactions in current FY
    const prizeResult = await this.prisma.transaction.aggregate({
      where: {
        userId,
        type: 'prize_credit',
        status: 'completed',
        createdAt: { gte: fyStart, lte: fyEnd },
      },
      _sum: { amount: true },
    });
    const totalPrizeCredits = prizeResult._sum.amount
      ? Number(prizeResult._sum.amount)
      : 0;

    // 2. Sum all entry_fee transactions in current FY
    const entryResult = await this.prisma.transaction.aggregate({
      where: {
        userId,
        type: 'entry_fee',
        status: 'completed',
        createdAt: { gte: fyStart, lte: fyEnd },
      },
      _sum: { amount: true },
    });
    const totalEntryFees = entryResult._sum.amount
      ? Number(entryResult._sum.amount)
      : 0;

    // 3. Calculate net winnings
    const netWinnings = totalPrizeCredits - totalEntryFees;

    // 4. If net winnings <= 0, no TDS applicable
    if (netWinnings <= 0) {
      this.logger.log(
        `TDS calculation for user ${userId}: netWinnings=${netWinnings} (<=0), no TDS`,
      );

      return {
        netWinnings: 0,
        tdsDue: 0,
        tdsAlreadyDeducted: 0,
        tdsOnWithdrawal: 0,
        withdrawalAfterTds: withdrawalAmount,
        financialYear: this.getFinancialYearLabel(),
      };
    }

    // 5. TDS due = 30% of net winnings
    const tdsDue = netWinnings * this.TDS_RATE;

    // 6. TDS already deducted in this FY
    const deductedResult = await this.prisma.transaction.aggregate({
      where: {
        userId,
        type: 'tds_deduction',
        status: 'completed',
        createdAt: { gte: fyStart, lte: fyEnd },
      },
      _sum: { amount: true },
    });
    const tdsAlreadyDeducted = deductedResult._sum.amount
      ? Number(deductedResult._sum.amount)
      : 0;

    // 7. TDS remaining = max(0, tdsDue - tdsAlreadyDeducted)
    const tdsRemaining = Math.max(0, tdsDue - tdsAlreadyDeducted);

    // 8. TDS on this withdrawal = min(tdsRemaining, withdrawalAmount * 0.30)
    const tdsOnWithdrawal = Math.min(
      tdsRemaining,
      withdrawalAmount * this.TDS_RATE,
    );

    // Round to 2 decimal places
    const tdsOnWithdrawalRounded =
      Math.round(tdsOnWithdrawal * 100) / 100;

    const withdrawalAfterTds =
      Math.round((withdrawalAmount - tdsOnWithdrawalRounded) * 100) / 100;

    this.logger.log(
      `TDS calculation for user ${userId}: netWinnings=${netWinnings}, tdsDue=${tdsDue}, ` +
        `alreadyDeducted=${tdsAlreadyDeducted}, tdsOnWithdrawal=${tdsOnWithdrawalRounded}, ` +
        `withdrawalAfterTds=${withdrawalAfterTds}`,
    );

    return {
      netWinnings: Math.round(netWinnings * 100) / 100,
      tdsDue: Math.round(tdsDue * 100) / 100,
      tdsAlreadyDeducted: Math.round(tdsAlreadyDeducted * 100) / 100,
      tdsOnWithdrawal: tdsOnWithdrawalRounded,
      withdrawalAfterTds,
      financialYear: this.getFinancialYearLabel(),
    };
  }

  // ── Deduct TDS (ACID Transaction) ──────────────────────────

  async deductTds(
    userId: string,
    walletId: string,
    amount: number,
    withdrawalTxnId: string,
  ) {
    if (amount <= 0) {
      return null; // No TDS to deduct
    }

    return this.prisma.$transaction(
      async (tx) => {
        // 1. Fetch wallet for balance tracking
        const wallet = await tx.wallet.findFirst({
          where: { id: walletId },
          select: { id: true, balance: true },
        });

        if (!wallet) {
          throw new NotFoundException('Wallet not found for TDS deduction');
        }

        const tdsDecimal = new Prisma.Decimal(amount);
        const balanceBefore = wallet.balance;
        const balanceAfter = wallet.balance.sub(tdsDecimal);

        // 2. Create TDS deduction transaction
        const tdsTxn = await tx.transaction.create({
          data: {
            walletId,
            userId,
            type: 'tds_deduction',
            amount: tdsDecimal,
            balanceBefore,
            balanceAfter,
            tdsAmount: tdsDecimal,
            referenceId: withdrawalTxnId,
            status: 'completed',
            metadata: {
              linkedWithdrawalTxnId: withdrawalTxnId,
              section: '194BA',
              rate: this.TDS_RATE,
              financialYear: this.getFinancialYearLabel(),
              deductedAt: new Date().toISOString(),
            },
          },
        });

        // 3. Deduct TDS from wallet balance
        await tx.wallet.update({
          where: { id: walletId },
          data: {
            balance: balanceAfter,
          },
        });

        this.logger.log(
          `TDS deducted: user=${userId} amount=${amount} withdrawalTxn=${withdrawalTxnId} tdsTxn=${tdsTxn.id}`,
        );

        return tdsTxn;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  // ── Helpers ─────────────────────────────────────────────────

  /**
   * Returns the start and end dates of the current Indian financial year.
   * FY runs from April 1 to March 31.
   */
  private getCurrentFinancialYear(): { fyStart: Date; fyEnd: Date } {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed: Jan=0, Apr=3

    let fyStartYear: number;
    if (month >= 3) {
      // April (3) to December (11): FY starts in current year
      fyStartYear = year;
    } else {
      // January (0) to March (2): FY started previous year
      fyStartYear = year - 1;
    }

    const fyStart = new Date(fyStartYear, 3, 1, 0, 0, 0, 0); // April 1
    const fyEnd = new Date(fyStartYear + 1, 2, 31, 23, 59, 59, 999); // March 31

    return { fyStart, fyEnd };
  }

  /**
   * Returns a human-readable label like "FY 2025-26".
   */
  private getFinancialYearLabel(): string {
    const { fyStart } = this.getCurrentFinancialYear();
    const startYear = fyStart.getFullYear();
    const endYear = startYear + 1;
    return `FY ${startYear}-${String(endYear).slice(-2)}`;
  }
}
