export enum DocumentType {
  AADHAAR = 'aadhaar',
  PAN = 'pan',
  VOTER_ID = 'voter_id',
}

export enum VerificationStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export interface KycDocument {
  id: string;
  userId: string;
  documentType: DocumentType;
  documentHash: string;
  frontImageUrl: string;
  backImageUrl: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  verifiedAt: Date | null;
  verifiedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}
