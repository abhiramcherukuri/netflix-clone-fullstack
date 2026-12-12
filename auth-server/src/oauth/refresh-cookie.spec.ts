import { describe, it, expect } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { refreshTokenFromCookie } from './refresh-cookie.ts';

const app = express();
app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.post(['/oauth/token', '/oauth/revoke'], refreshTokenFromCookie, (req, res) => {
  res.json(req.body);
});

describe('refreshTokenFromCookie', () => {
  it.each(['/oauth/revoke', '/oauth/revoke/', '/OAuth/Revoke'])(
    'rejects %s without the XSRF header',
    async (path) => {
      const response = await request(app).post(path).type('form').send({ client_id: 'x' });

      expect(response.status).toBe(403);
    },
  );

  it('takes the refresh token from its cookie when the XSRF header matches', async () => {
    const response = await request(app)
      .post('/oauth/token')
      .set('Cookie', 'XSRF-TOKEN=abc; refresh_token=the-token')
      .set('X-XSRF-TOKEN', 'abc')
      .type('form')
      .send({ grant_type: 'refresh_token' });

    expect(response.body.refresh_token).toBe('the-token');
  });
});
