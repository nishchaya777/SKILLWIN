export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
  ENTRY_FEE = 'entry_fee',
  ENTRY_FEE_REFUND = 'entry_fee_refund',
  PRIZE_CREDIT = 'prize_credit',
  BONUS_CREDIT = 'bonus_credit',
  BONUS_DEBIT = 'bonus_debit',
  TDS_DEDUCTION = 'tds_deduction',
  PLATFORM_FEE = 'platform_fee',
}

export enum TransactionStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REVERSED = 'reversed',
}

export interface WalletBalance {
  depositBalance: number;
  winningsBalance: number;
  bonusBalance: number;
  totalBalance: number;
}

export interface DepositRequest {
  amount: number;
  paymentMethod: string;
}

export interface WithdrawRequest {
  amount: number;
  bankAccountId: string;
}
