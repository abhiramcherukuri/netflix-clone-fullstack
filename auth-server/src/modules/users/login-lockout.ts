import { getRedisClient } from '#config';
import { TooManyRequestsError, UnauthorizedError } from '#utils';
import { USER_MESSAGES } from './users.constants.ts';

export const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_SECONDS = 15 * 60;

/**
 * Runs a password check, allowing 5 failures per email and IP before a 15 minute lock.
 */
export const withLoginLockout = async <T>(
  email: string,
  ip: string,
  checkPassword: () => Promise<T>,
): Promise<T> => {
  const redis = getRedisClient();
  const key = `auth:login-attempts:${email.trim().toLowerCase()}:${ip}`;

  // Count before checking, so parallel guesses cannot slip past the limit
  const attempts = await redis.incr(key);
  await redis.expire(key, LOCK_SECONDS, 'NX');
  if (attempts > MAX_LOGIN_ATTEMPTS) {
    throw new TooManyRequestsError(USER_MESSAGES.LOGIN_LOCKED);
  }

  try {
    const result = await checkPassword();
    await redis.del(key);
    return result;
  } catch (error) {
    if (!(error instanceof UnauthorizedError) || attempts < MAX_LOGIN_ATTEMPTS) throw error;

    // The 5th failure starts the full lock
    await redis.expire(key, LOCK_SECONDS);
    throw new TooManyRequestsError(USER_MESSAGES.LOGIN_LOCKED);
  }
};
