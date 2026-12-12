import { API_RESOURCE } from '@constants/auth.constants';

export const authConfig = {
  issuer: 'http://localhost:3001',
  clientId: 'netflix-web',
  redirectUri: `${window.location.origin}/callback`,
  postLogoutRedirectUri: window.location.origin,
  scope: `openid profile email ${API_RESOURCE.SCOPE}`,
} as const;
