import type { ContentType, Genre, MaturityRating } from '@constants/content.constants';

export interface Content {
  _id: string;
  title: string;
  description: string;
  type: ContentType;
  genres: Genre[];
  releaseYear: number;
  maturityRating: MaturityRating;
  duration?: number;
  thumbnailUrl: string;
  bannerUrl: string;
}
