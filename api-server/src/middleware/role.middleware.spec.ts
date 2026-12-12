import { describe, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import { requireRole } from './role.middleware.ts';

const run = (role?: 'user' | 'admin') => {
  const req = { user: role ? { role } : undefined } as unknown as Request;
  const next = vi.fn();

  requireRole('admin')(req, {} as Response, next);

  return next;
};

describe('requireRole', () => {
  it('rejects a request without a user', () => {
    expect(() => run()).toThrow('Authentication required');
  });

  it('rejects a user without the role', () => {
    expect(() => run('user')).toThrow('Insufficient permissions');
  });

  it('lets a user with the role through', () => {
    expect(run('admin')).toHaveBeenCalledOnce();
  });
});
