import type { Request, Response } from 'express';
import { contentService } from './content.service.ts';
import {
  contentIdSchema,
  createContentSchema,
  genreSchema,
  listContentQuerySchema,
  updateContentSchema,
} from './content.dto.ts';

export const contentController = {
  list: async (req: Request, res: Response): Promise<void> => {
    const query = listContentQuerySchema.parse(req.query);
    const { items, total } = await contentService.list(query);

    res
      .status(200)
      .json({ success: true, data: items, page: query.page, limit: query.limit, total });
  },

  trending: async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ success: true, data: await contentService.trending() });
  },

  newReleases: async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ success: true, data: await contentService.newReleases() });
  },

  byGenre: async (req: Request, res: Response): Promise<void> => {
    const genre = genreSchema.parse(req.params.genre);
    res.status(200).json({ success: true, data: await contentService.byGenre(genre) });
  },

  getById: async (req: Request, res: Response): Promise<void> => {
    const id = contentIdSchema.parse(req.params.id);
    res.status(200).json({ success: true, data: await contentService.getPublished(id) });
  },

  create: async (req: Request, res: Response): Promise<void> => {
    const data = createContentSchema.parse(req.body);
    res.status(201).json({ success: true, data: await contentService.create(data) });
  },

  update: async (req: Request, res: Response): Promise<void> => {
    const id = contentIdSchema.parse(req.params.id);
    const changes = updateContentSchema.parse(req.body);
    res.status(200).json({ success: true, data: await contentService.update(id, changes) });
  },

  remove: async (req: Request, res: Response): Promise<void> => {
    await contentService.remove(contentIdSchema.parse(req.params.id));
    res.status(200).json({ success: true });
  },
};
