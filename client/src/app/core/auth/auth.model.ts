export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  subscription?: {
    plan: 'none' | 'basic' | 'standard' | 'premium';
    status: 'active' | 'inactive' | 'cancelled';
  };
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

export interface IdTokenClaims {
  sub: string;
  name?: string;
  email?: string;
  role?: 'user' | 'admin';
  subscription?: {
    plan: 'none' | 'basic' | 'standard' | 'premium';
    status: 'active' | 'inactive' | 'cancelled';
  };
  exp?: number;
  iat?: number;
  iss?: string;
}
