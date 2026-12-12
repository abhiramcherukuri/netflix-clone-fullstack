import { describe, it, expect, beforeEach, vi } from 'vitest';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  role: 'user',
  repository: {
    findPage: vi.fn(),
    findTrending: vi.fn(),
    findPublishedById: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('../../middleware/auth.middleware.ts', () => ({
  authenticate: (req: Request, _res: Response, next: NextFunction) => {
    req.user = { role: mocks.role } as Request['user'];
    next();
  },
}));

vi.mock('./content.repository.ts', () => ({ contentRepository: mocks.repository }));

import { contentRouter } from './content.routes.ts';
import { errorHandler } from '../../middleware/error.middleware.ts';

const ID = '0123456789abcdef01234567';

const app = express();
app.use(express.json());
app.use('/content', contentRouter);
app.use(errorHandler);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.role = 'user';
});

describe('content routes', () => {
  it('returns 404 for a missing or unpublished item', async () => {
    mocks.repository.findPublishedById.mockResolvedValue(null);

    const response = await request(app).get(`/content/${ID}`);

    expect(response.status).toBe(404);
  });

  it('does not read "trending" as an id', async () => {
    mocks.repository.findTrending.mockResolvedValue([]);

    const response = await request(app).get('/content/trending');

    expect(response.status).toBe(200);
  });

  it('returns 403 when a normal user creates content', async () => {
    const response = await request(app).post('/content').send({});

    expect(response.status).toBe(403);
    expect(mocks.repository.create).not.toHaveBeenCalled();
  });

  it.each(['/content?limit=500', '/content/genre/cooking', '/content/not-an-id'])(
    'returns 400 for %s',
    async (path) => {
      const response = await request(app).get(path);

      expect(response.status).toBe(400);
    },
  );

  it('removes the duration when a movie becomes a series', async () => {
    mocks.role = 'admin';
    mocks.repository.findById.mockResolvedValue({ type: 'movie' });
    mocks.repository.updateById.mockResolvedValue({ type: 'series' });

    const response = await request(app).put(`/content/${ID}`).send({ type: 'series' });

    expect(response.status).toBe(200);
    expect(mocks.repository.updateById).toHaveBeenCalledWith(ID, { type: 'series' }, true);
  });
});
