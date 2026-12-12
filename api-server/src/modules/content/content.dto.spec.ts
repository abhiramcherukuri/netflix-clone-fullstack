import { describe, it, expect } from 'vitest';
import { createContentSchema, updateContentSchema, listContentQuerySchema } from './content.dto.ts';

const movie = {
  title: 'Paper Lanterns',
  description: 'A night market closes for good.',
  type: 'movie',
  genres: ['drama'],
  releaseYear: 2024,
  maturityRating: 'teen',
  duration: 104,
  thumbnailUrl: '/posters/paper-lanterns.svg',
  bannerUrl: 'https://example.com/banner.svg',
};

describe('content schemas', () => {
  it('accepts a valid movie', () => {
    expect(createContentSchema.safeParse(movie).success).toBe(true);
  });

  it.each(['//evil.example/a.png', '/\\evil.example/a.png', 'javascript:alert(1)', 'http://a.b'])(
    'rejects the image URL %s',
    (thumbnailUrl) => {
      expect(createContentSchema.safeParse({ ...movie, thumbnailUrl }).success).toBe(false);
    },
  );

  it('rejects a series with a duration', () => {
    expect(createContentSchema.safeParse({ ...movie, type: 'series' }).success).toBe(false);
  });

  it('does not let a client set the view count', () => {
    expect(createContentSchema.safeParse({ ...movie, viewCount: 999 }).success).toBe(false);
  });

  it('keeps an update to only the fields that were sent', () => {
    expect(updateContentSchema.parse({ title: 'New title' })).toEqual({ title: 'New title' });
  });

  it('fills in list query defaults and limits the page size', () => {
    expect(listContentQuerySchema.parse({})).toEqual({ page: 1, limit: 20, sort: 'newest' });
    expect(listContentQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
    expect(listContentQuerySchema.safeParse({ genre: { $ne: null } }).success).toBe(false);
  });
});
