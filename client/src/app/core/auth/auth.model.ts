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
