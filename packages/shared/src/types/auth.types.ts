export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  phone: string;
  password: string;
  displayName?: string;
  dateOfBirth: string;
  state: string;
  pincode?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  type: string;
  jti?: string;
  iat?: number;
  exp?: number;
}
