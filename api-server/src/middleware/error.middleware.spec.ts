import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { errorHandler } from './error.middleware.ts';
import { NotFoundError } from '../utils/app-error.ts';

const buildApp = () => {
  const app = express();
  app.get('/missing', () => {
    throw new NotFoundError('Nothing here');
  });
  app.use(errorHandler);
  return app;
};

describe('errorHandler', () => {
  it('turns an AppError into its status code and JSON body', async () => {
    const response = await request(buildApp()).get('/missing');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
