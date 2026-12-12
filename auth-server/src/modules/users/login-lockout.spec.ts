import { describe, it, expect, beforeEach, vi } from 'vitest';

const store = vi.hoisted(() => new Map<string, number>());

vi.mock('#config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#config')>()),
  getRedisClient: () => ({
    incr: async (key: string) => {
      const next = (store.get(key) ?? 0) + 1;
      store.set(key, next);
      return next;
    },
    expire: async () => 1,
    del: async (key: string) => Number(store.delete(key)),
  }),
}));

import { withLoginLockout, MAX_LOGIN_ATTEMPTS } from './login-lockout.ts';
import { TooManyRequestsError, UnauthorizedError } from '#utils';

const succeed = async () => 'user';
const fail = async (): Promise<string> => {
  throw new UnauthorizedError();
};
const attempt = (check: () => Promise<string>) =>
  withLoginLockout('test@example.com', '127.0.0.1', check);

const failTimes = async (times: number) => {
  for (let i = 0; i < times; i++) {
    await expect(attempt(fail)).rejects.toThrow(UnauthorizedError);
  }
};

beforeEach(() => store.clear());

describe('withLoginLockout', () => {
  it('locks on the 5th failure, even for the right password afterwards', async () => {
    await failTimes(MAX_LOGIN_ATTEMPTS - 1);

    await expect(attempt(fail)).rejects.toThrow(TooManyRequestsError);
    await expect(attempt(succeed)).rejects.toThrow(TooManyRequestsError);
  });

  it('clears the count after a successful sign-in', async () => {
    await failTimes(MAX_LOGIN_ATTEMPTS - 1);
    await attempt(succeed);

    await failTimes(MAX_LOGIN_ATTEMPTS - 1);
  });
});
