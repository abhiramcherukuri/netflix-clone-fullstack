import { describe, it, expect } from 'vitest';
import { RegisterUserSchema } from './users.dto.ts';

const validInput = {
  name: 'Test User',
  email: 'Test@Example.com',
  password: 'Str0ng!Pass',
};

describe('RegisterUserSchema', () => {
  it('accepts valid input and lowercases the email', () => {
    const result = RegisterUserSchema.safeParse(validInput);

    expect(result.success && result.data.email).toBe('test@example.com');
  });

  it('rejects a password without a special character', () => {
    const result = RegisterUserSchema.safeParse({ ...validInput, password: 'Password123' });

    expect(result.success).toBe(false);
  });

  it('rejects self-registration as admin', () => {
    const result = RegisterUserSchema.safeParse({ ...validInput, role: 'admin' });

    expect(result.success).toBe(false);
  });
});
