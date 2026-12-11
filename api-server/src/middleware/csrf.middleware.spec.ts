import { describe, it, expect } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { verifyCsrf } from './csrf.middleware.ts';
import { errorHandler } from './error.middleware.ts';

const buildApp = () => {
  const app = express();
  app.use(cookieParser());
  app.use(verifyCsrf);
  app.get('/thing', (_req, res) => {
    res.sendStatus(200);
  });
  app.post('/thing', (_req, res) => {
    res.sendStatus(200);
  });
  app.use(errorHandler);
  return app;
};

describe('verifyCsrf', () => {
  it('lets GET requests through without a header', async () => {
    const response = await request(buildApp()).get('/thing');

    expect(response.status).toBe(200);
  });

  it('rejects a POST without the header', async () => {
    const response = await request(buildApp()).post('/thing').set('Cookie', 'XSRF-TOKEN=abc');

    expect(response.status).toBe(403);
  });

  it('rejects a POST whose header differs from the cookie', async () => {
    const response = await request(buildApp())
      .post('/thing')
      .set('Cookie', 'XSRF-TOKEN=abc')
      .set('X-XSRF-TOKEN', 'different');

    expect(response.status).toBe(403);
  });

  it('rejects a POST with a header but no cookie', async () => {
    const response = await request(buildApp()).post('/thing').set('X-XSRF-TOKEN', 'abc');

    expect(response.status).toBe(403);
  });

  it('accepts a POST when the header matches the cookie', async () => {
    const response = await request(buildApp())
      .post('/thing')
      .set('Cookie', 'XSRF-TOKEN=abc')
      .set('X-XSRF-TOKEN', 'abc');

    expect(response.status).toBe(200);
  });
});
