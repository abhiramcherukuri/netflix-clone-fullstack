import type { ContentType, Genre } from '../../config/index.ts';
import { ContentModel, type ContentRecord } from './content.model.ts';
import type { CreateContentDto, ListContentQuery, UpdateContentDto } from './content.dto.ts';

const SORT_ORDERS = {
  newest: { createdAt: -1, _id: -1 },
  popular: { viewCount: -1, _id: -1 },
  title: { title: 1, _id: 1 },
} as const;

// Every list goes through this, so unpublished items never leak
const findPublished = (
  filter: { type?: ContentType; genres?: Genre },
  sort: keyof typeof SORT_ORDERS,
  limit: number,
  skip = 0,
): Promise<ContentRecord[]> =>
  ContentModel.find({ ...filter, isPublished: true })
    .sort(SORT_ORDERS[sort])
    .skip(skip)
    .limit(limit)
    .lean<ContentRecord[]>()
    .exec();

export const contentRepository = {
  findPage: async ({
    page,
    limit,
    type,
    genre,
    sort,
  }: ListContentQuery): Promise<{ items: ContentRecord[]; total: number }> => {
    const filter = { ...(type && { type }), ...(genre && { genres: genre }) };

    const [items, total] = await Promise.all([
      findPublished(filter, sort, limit, (page - 1) * limit),
      ContentModel.countDocuments({ ...filter, isPublished: true }).exec(),
    ]);

    return { items, total };
  },

  findTrending: (limit: number): Promise<ContentRecord[]> => findPublished({}, 'popular', limit),

  findNewest: (limit: number): Promise<ContentRecord[]> => findPublished({}, 'newest', limit),

  findByGenre: (genre: Genre, limit: number): Promise<ContentRecord[]> =>
    findPublished({ genres: genre }, 'popular', limit),

  findPublishedById: (id: string): Promise<ContentRecord | null> =>
    ContentModel.findOne({ _id: id, isPublished: true }).lean<ContentRecord>().exec(),

  // Includes unpublished items: for admin changes only
  findById: (id: string): Promise<ContentRecord | null> =>
    ContentModel.findById(id).lean<ContentRecord>().exec(),

  create: async (data: CreateContentDto): Promise<ContentRecord> => {
    const created = await ContentModel.create(data);
    return created.toObject<ContentRecord>();
  },

  // For the seed script: safe to run twice
  upsertByTitle: async (data: CreateContentDto & { viewCount: number }): Promise<void> => {
    await ContentModel.updateOne({ title: data.title }, data, {
      upsert: true,
      runValidators: true,
    }).exec();
  },

  // Loads and saves the document, so request data is never used to build a query
  updateById: async (
    id: string,
    changes: UpdateContentDto,
    removeDuration = false,
  ): Promise<ContentRecord | null> => {
    const content = await ContentModel.findById(id).exec();
    if (!content) return null;

    content.set(changes);
    if (removeDuration) content.set('duration', undefined);
    await content.save();

    return content.toObject<ContentRecord>();
  },

  deleteById: (id: string): Promise<ContentRecord | null> =>
    ContentModel.findByIdAndDelete(id).lean<ContentRecord>().exec(),
};
