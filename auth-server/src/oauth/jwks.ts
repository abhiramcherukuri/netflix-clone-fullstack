import crypto from 'node:crypto';

import fs from 'node:fs';

// Local signing key, kept outside src/ so it survives restarts. Never commit it.
const KEY_FILE = new URL('../../.keys/signing-key.json', import.meta.url);

export interface JWKKey extends crypto.JsonWebKey {
  use: string;
  alg: string;
  kid: string;
}

export const CRYPTO_KEY_CONFIG = {
  RSA_MODULUS_LENGTH: 2048,
  KEY_ID_BYTES: 16,
  SIGNING_ALGORITHM: 'RS256',
  KEY_USE: 'sig',
} as const;

/**
 * RS256 JWKS Keystore.
 * Loads the signing key from disk, creating it on first run so it survives restarts.
 */
class Keystore {
  private readonly jwk: JWKKey;

  constructor() {
    this.jwk = this.loadOrCreateKey();
  }

  private loadOrCreateKey(): JWKKey {
    if (fs.existsSync(KEY_FILE)) {
      return JSON.parse(fs.readFileSync(KEY_FILE, 'utf8')) as JWKKey;
    }

    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: CRYPTO_KEY_CONFIG.RSA_MODULUS_LENGTH,
    });
    const jwk: JWKKey = {
      ...privateKey.export({ format: 'jwk' }),
      use: CRYPTO_KEY_CONFIG.KEY_USE,
      alg: CRYPTO_KEY_CONFIG.SIGNING_ALGORITHM,
      kid: crypto.randomBytes(CRYPTO_KEY_CONFIG.KEY_ID_BYTES).toString('hex'),
    };

    fs.mkdirSync(new URL('.', KEY_FILE), { recursive: true });
    fs.writeFileSync(KEY_FILE, JSON.stringify(jwk), { mode: 0o600 });
    return jwk;
  }

  /**
   * Returns the full JWK (including private parameters) for the Auth Server to sign tokens
   */
  public getSigningKeys(): JWKKey[] {
    return [this.jwk];
  }

  /**
   * Returns only public JWK parameters (kty, n, e, alg, kid, use) for public exposure
   */
  public getPublicJwks(): { keys: JWKKey[] } {
    const publicKey: JWKKey = {
      kty: this.jwk.kty,
      use: this.jwk.use,
      alg: this.jwk.alg,
      kid: this.jwk.kid,
      n: this.jwk.n,
      e: this.jwk.e,
    };
    return { keys: [publicKey] };
  }
}

export const keystore = new Keystore();
