export enum PropertyOwnerStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

export enum EscrowStatus {
  PENDING = 'pending',
  SIGNED = 'signed',
  ACTIVE = 'active',
  RELEASED = 'released',
  DISPUTED = 'disputed',
}

export enum TransferStatus {
  PENDING = 'pending',
  DOCUMENTS_SENT = 'documents_sent',
  ACCEPTED = 'accepted',
  REGISTRY_INITIATED = 'registry_initiated',
  COMPLETED = 'completed',
  DISPUTED = 'disputed',
}

export enum PayoutStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum PropertyStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  VERIFIED = 'verified',
  ESCROW_PENDING = 'escrow_pending',
  ESCROW_ACTIVE = 'escrow_active',
  LISTED = 'listed',
  TOURNAMENT_ACTIVE = 'tournament_active',
  AWARDED = 'awarded',
  TRANSFERRING = 'transferring',
  TRANSFERRED = 'transferred',
  REJECTED = 'rejected',
}

export interface PricingFormula {
  entryFee: number;
  entryFeeBeforeGST: number;
  gstAmount: number;
  ownerPayout: number;
  platformFee: number;
  tdsOnWinnings: number;
  totalCollected: number;
}
