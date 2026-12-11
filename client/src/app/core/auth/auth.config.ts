import { AuthConfig } from 'angular-oauth2-oidc';

// Resource server that receives the access token
export const API_BASE_URL = 'http://localhost:3000';

export const authConfig: AuthConfig = {
  // Identity Provider (Auth Server) issuer URL
  issuer: 'http://localhost:3001',

  // OAuth 2.0 Client ID registered in Auth Server
  clientId: 'netflix-web',

  // Authorization Code flow with PKCE (Proof Key for Code Exchange)
  responseType: 'code',

  // Where to redirect after user authenticates on Auth Server
  redirectUri: window.location.origin + '/callback',

  // Where to redirect after user logs out from Auth Server
  postLogoutRedirectUri: window.location.origin,

  // Requested OpenID Connect scopes
  scope: 'openid profile email',

  // Strict discovery document validation false for local development
  strictDiscoveryDocumentValidation: false,

  // Clear session on logout
  clearHashAfterLogin: true,
};
