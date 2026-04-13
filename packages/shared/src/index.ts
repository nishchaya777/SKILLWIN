// Types
export {
  UserStatus,
  KycStatus,
  type UserProfile,
} from './types/user.types';

export {
  type LoginRequest,
  type RegisterRequest,
  type TokenPair,
  type JwtPayload,
} from './types/auth.types';

export {
  TransactionType,
  TransactionStatus,
  type WalletBalance,
  type DepositRequest,
  type WithdrawRequest,
} from './types/wallet.types';

export {
  DocumentType,
  VerificationStatus,
  type KycDocument,
} from './types/kyc.types';

export {
  type ApiResponse,
  type PaginatedResponse,
} from './types/api-response.types';

// Constants
export { AdminRole } from './constants/roles';
export { BLOCKED_STATES, type BlockedStateCode } from './constants/blocked-states';
export { ERROR_CODES, type ErrorCode } from './constants/error-codes';

// Utils
export { hashDocument } from './utils/hash';
export { isValidPhone, isValidPincode, isOver18 } from './utils/validators';

// Game types
export * from './types/game.types';
export * from './types/ws-events.types';

// Game constants
export * from './constants/game.constants';

// Property Owner types
export * from './types/property-owner.types';

// Progression constants
export * from './constants/progression.constants';
