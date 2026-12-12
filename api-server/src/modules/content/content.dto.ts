import { z } from 'zod';
import { CONTENT_TYPES, GENRES, MATURITY_RATINGS } from '../../config/index.ts';

export const CONTENT_SORTS = ['newest', 'popular', 'title'] as const;

// A path on our own site or an https URL. Rejects //host, javascript: and data:
const imageUrl = z
  .string()
  .max(2048)
  .regex(/^(?:https:\/\/|\/(?![/\\]))\S*$/, 'Must be a relative path or an https URL');

// No .default() here: it would still apply in the partial update schema and overwrite data
const contentFields = z.strictObject({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(2000),
  type: z.enum(CONTENT_TYPES),
  genres: z.array(z.enum(GENRES)).min(1),
  releaseYear: z.number().int().min(1888).max(2100),
  maturityRating: z.enum(MATURITY_RATINGS),
  duration: z.number().int().positive().optional(),
  cast: z
    .array(
      z.strictObject({
        name: z.string().trim().min(1).max(100),
        role: z.string().trim().min(1).max(100),
      }),
    )
    .max(50)
    .optional(),
  director: z.string().trim().min(1).max(100).optional(),
  thumbnailUrl: imageUrl,
  bannerUrl: imageUrl,
  isPublished: z.boolean().optional(),
});

const hasValidDuration = (content: { type?: string; duration?: number }): boolean =>
  content.type !== 'series' || content.duration === undefined;

const durationError = { message: 'Only movies have a duration', path: ['duration'] };

export const createContentSchema = contentFields.refine(hasValidDuration, durationError);

export const updateContentSchema = contentFields.partial().refine(hasValidDuration, durationError);

export const listContentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  type: z.enum(CONTENT_TYPES).optional(),
  genre: z.enum(GENRES).optional(),
  sort: z.enum(CONTENT_SORTS).default('newest'),
});

export const contentIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const genreSchema = z.enum(GENRES);

export type CreateContentDto = z.infer<typeof createContentSchema>;
export type UpdateContentDto = z.infer<typeof updateContentSchema>;
export type ListContentQuery = z.infer<typeof listContentQuerySchema>;
