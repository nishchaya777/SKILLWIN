export enum UserStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  BANNED = 'banned',
  DEACTIVATED = 'deactivated',
}

export enum KycStatus {
  PENDING = 'pending',
  SUBMITTED = 'submitted',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  phone: string;
  displayName: string | null;
  dateOfBirth: Date;
  state: string;
  pincode: string | null;
  avatarUrl: string | null;
  status: UserStatus;
  kycStatus: KycStatus;
  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
