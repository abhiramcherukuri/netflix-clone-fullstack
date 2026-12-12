import type { Adapter, AdapterPayload } from 'oidc-provider';
import { getRedisClient, ACCESS_TOKEN_TTL_SECONDS, REVOKED_BEFORE_PREFIX } from '#config';

export const OIDC_REDIS_NAMESPACE = 'auth:oidc';

const accountIndexKey = (accountId: string): string =>
  `${OIDC_REDIS_NAMESPACE}:account:${accountId}`;

// Only tokens and codes are revoked with their grant. An Interaction also carries a grantId,
// but must survive when the old grant is revoked during an account switch.
const GRANTABLE_MODELS = new Set([
  'AccessToken',
  'AuthorizationCode',
  'RefreshToken',
  'DeviceCode',
  'BackchannelAuthenticationRequest',
]);

/**
 * Redis Storage Adapter for oidc-provider.
 * Namespaces all keys under 'auth:oidc:<model>:<id>' with automated TTL expiration.
 */
export class RedisAdapter implements Adapter {
  private readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  private key(id: string): string {
    return `${OIDC_REDIS_NAMESPACE}:${this.name}:${id}`;
  }

  /**
   * Upserts a session, grant, or token record with automatic TTL expiration
   * and maintains secondary indexes for 'uid' and 'userCode'.
   */
  async upsert(id: string, payload: AdapterPayload, expiresIn: number): Promise<void> {
    const redis = getRedisClient();
    const key = this.key(id);
    const serialized = JSON.stringify(payload);

    if (expiresIn) {
      await redis.set(key, serialized, { EX: expiresIn });
    } else {
      await redis.set(key, serialized);
    }

    // 1. Secondary Index for Session 'uid' (Required by findByUid)
    if (payload.uid) {
      const uidKey = `${OIDC_REDIS_NAMESPACE}:uid:${payload.uid}`;
      if (expiresIn) {
        await redis.set(uidKey, id, { EX: expiresIn });
      } else {
        await redis.set(uidKey, id);
      }
    }

    // 2. Secondary Index for Device Authorization 'userCode'
    if (payload.userCode) {
      const userCodeKey = `${OIDC_REDIS_NAMESPACE}:userCode:${payload.userCode}`;
      if (expiresIn) {
        await redis.set(userCodeKey, id, { EX: expiresIn });
      } else {
        await redis.set(userCodeKey, id);
      }
    }

    // 3. Track Grant Associations for Cascading Revocation
    if (payload.grantId && GRANTABLE_MODELS.has(this.name)) {
      const grantKey = `${OIDC_REDIS_NAMESPACE}:grant:${payload.grantId}`;
      await redis.rPush(grantKey, key);
      if (expiresIn) {
        // Only ever extend: a short-lived code must not cut the refresh token's index short
        await redis.expire(grantKey, expiresIn, 'NX');
        await redis.expire(grantKey, expiresIn, 'GT');
      }
    }

    // 4. Track everything that belongs to an account, so a password reset can end it all
    if (payload.accountId) {
      const indexKey = accountIndexKey(payload.accountId);
      await redis.sAdd(indexKey, key);
      if (expiresIn) {
        await redis.expire(indexKey, expiresIn, 'NX');
        await redis.expire(indexKey, expiresIn, 'GT');
      }
    }
  }

  /**
   * Finds an existing record by ID
   */
  async find(id: string): Promise<AdapterPayload | undefined> {
    const redis = getRedisClient();
    const data = await redis.get(this.key(id));
    if (!data) return undefined;
    return JSON.parse(data) as AdapterPayload;
  }

  /**
   * Finds record by userCode (used in device authorization flows)
   */
  async findByUserCode(userCode: string): Promise<AdapterPayload | undefined> {
    const redis = getRedisClient();
    const id = await redis.get(`${OIDC_REDIS_NAMESPACE}:userCode:${userCode}`);
    if (!id) return undefined;
    return this.find(id);
  }

  /**
   * Finds record by internal session uid
   */
  async findByUid(uid: string): Promise<AdapterPayload | undefined> {
    const redis = getRedisClient();
    const id = await redis.get(`${OIDC_REDIS_NAMESPACE}:uid:${uid}`);
    if (!id) return undefined;
    return this.find(id);
  }

  /**
   * Deletes a session or token record upon logout or revocation
   */
  async destroy(id: string): Promise<void> {
    const redis = getRedisClient();
    const key = this.key(id);
    const data = await redis.get(key);
    if (data) {
      try {
        const payload = JSON.parse(data) as AdapterPayload;
        if (payload.uid) {
          await redis.del(`${OIDC_REDIS_NAMESPACE}:uid:${payload.uid}`);
        }
        if (payload.userCode) {
          await redis.del(`${OIDC_REDIS_NAMESPACE}:userCode:${payload.userCode}`);
        }
      } catch {
        // Ignore JSON parse errors on cleanup
      }
    }
    await redis.del(key);
  }

  /**
   * Revokes all tokens associated with a specific grant ID
   */
  async revokeByGrantId(grantId: string): Promise<void> {
    const redis = getRedisClient();
    const grantKey = `${OIDC_REDIS_NAMESPACE}:grant:${grantId}`;
    const tokenKeys: string[] = await redis.lRange(grantKey, 0, -1);
    if (tokenKeys && tokenKeys.length > 0) {
      await redis.del([...tokenKeys, grantKey]);
    } else {
      await redis.del(grantKey);
    }
  }

  /**
   * Consumes a one-time token/code (e.g. authorization code or refresh token rotation)
   */
  async consume(id: string): Promise<void> {
    const redis = getRedisClient();
    const key = this.key(id);
    const data = await redis.get(key);
    if (data) {
      const payload = JSON.parse(data) as AdapterPayload;
      payload.consumed = Math.floor(Date.now() / 1000);
      const ttl = await redis.ttl(key);
      if (ttl > 0) {
        await redis.set(key, JSON.stringify(payload), { EX: ttl });
      }
    }
  }
}

/**
 * Signs an account out everywhere: deletes its sessions, grants and refresh tokens,
 * and makes the API Server reject the access tokens already issued.
 */
export const endAllSessions = async (accountId: string): Promise<void> => {
  const redis = getRedisClient();
  const indexKey = accountIndexKey(accountId);
  const keys: string[] = await redis.sMembers(indexKey);
  await redis.del([...keys, indexKey]);

  // Set after deleting, so a token issued in between is rejected too
  await redis.set(`${REVOKED_BEFORE_PREFIX}${accountId}`, String(Math.floor(Date.now() / 1000)), {
    EX: ACCESS_TOKEN_TTL_SECONDS,
  });
};
