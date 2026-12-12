import type { Genre } from '../../config/index.ts';
import { NotFoundError, ValidationError } from '../../utils/index.ts';
import { contentRepository } from './content.repository.ts';
import type { ContentRecord } from './content.model.ts';
import type { CreateContentDto, ListContentQuery, UpdateContentDto } from './content.dto.ts';

const ROW_SIZES = { TRENDING: 10, NEW_RELEASES: 10, GENRE: 20 } as const;

const found = (content: ContentRecord | null): ContentRecord => {
  if (!content) throw new NotFoundError('Content not found');
  return content;
};

export const contentService = {
  list: (query: ListContentQuery) => contentRepository.findPage(query),

  trending: () => contentRepository.findTrending(ROW_SIZES.TRENDING),

  newReleases: () => contentRepository.findNewest(ROW_SIZES.NEW_RELEASES),

  byGenre: (genre: Genre) => contentRepository.findByGenre(genre, ROW_SIZES.GENRE),

  getPublished: async (id: string): Promise<ContentRecord> =>
    found(await contentRepository.findPublishedById(id)),

  create: (data: CreateContentDto) => contentRepository.create(data),

  update: async (id: string, changes: UpdateContentDto): Promise<ContentRecord> => {
    const existing = found(await contentRepository.findById(id));
    const isSeries = (changes.type ?? existing.type) === 'series';

    // The schema only sees the request, so check against the stored type too
    if (isSeries && changes.duration !== undefined) {
      throw new ValidationError('Only movies have a duration');
    }

    return found(await contentRepository.updateById(id, changes, isSeries));
  },

  remove: async (id: string): Promise<void> => {
    found(await contentRepository.deleteById(id));
  },
};
