import { Schema, model, type Types } from 'mongoose';
import {
  CONTENT_TYPES,
  GENRES,
  MATURITY_RATINGS,
  type ContentType,
  type Genre,
  type MaturityRating,
} from '../../config/index.ts';

export interface CastMember {
  name: string;
  role: string;
}

export interface Content {
  title: string;
  description: string;
  type: ContentType;
  genres: Genre[];
  releaseYear: number;
  maturityRating: MaturityRating;
  duration?: number;
  cast: CastMember[];
  director?: string;
  thumbnailUrl: string;
  bannerUrl: string;
  isPublished: boolean;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// The shape a .lean() read returns
export type ContentRecord = Content & { _id: Types.ObjectId };

const castMemberSchema = new Schema<CastMember>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const contentSchema = new Schema<Content>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    type: { type: String, enum: CONTENT_TYPES, required: true },
    genres: { type: [{ type: String, enum: GENRES }], required: true },
    releaseYear: { type: Number, required: true },
    maturityRating: { type: String, enum: MATURITY_RATINGS, required: true },
    duration: { type: Number },
    cast: { type: [castMemberSchema], default: [] },
    director: { type: String, trim: true },
    thumbnailUrl: { type: String, required: true },
    bannerUrl: { type: String, required: true },
    isPublished: { type: Boolean, default: false },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

// _id breaks ties, so paging never repeats or skips an item
contentSchema.index({ isPublished: 1, viewCount: -1, _id: -1 });
contentSchema.index({ isPublished: 1, createdAt: -1, _id: -1 });
contentSchema.index({ isPublished: 1, genres: 1 });

export const ContentModel = model<Content>('Content', contentSchema);
