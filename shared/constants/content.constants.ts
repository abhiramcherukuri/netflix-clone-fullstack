// Content values the API Server and Angular must agree on
export const CONTENT_TYPES = ['movie', 'series'] as const;

export const GENRES = [
  'action',
  'animation',
  'comedy',
  'documentary',
  'drama',
  'horror',
  'sci-fi',
  'thriller',
] as const;

export const MATURITY_RATINGS = ['kids', 'teen', 'adult'] as const;

export type ContentType = (typeof CONTENT_TYPES)[number];
export type Genre = (typeof GENRES)[number];
export type MaturityRating = (typeof MATURITY_RATINGS)[number];
