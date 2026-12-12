import { Service, computed, inject, signal } from '@angular/core';
import { GENRES, type Genre } from '@constants/content.constants';
import type { Content } from './content.model';
import { ContentService } from './content.service';

export interface ContentRow {
  id: string;
  title: string;
  items: Content[];
  status: 'loading' | 'ready' | 'error';
}

interface RowSource {
  id: string;
  title: string;
  fetch: (service: ContentService) => Promise<Content[]>;
}

const GENRE_TITLES: Record<Genre, string> = {
  action: 'Action',
  animation: 'Animation',
  comedy: 'Comedies',
  documentary: 'Documentaries',
  drama: 'Dramas',
  horror: 'Horror',
  'sci-fi': 'Sci-Fi',
  thriller: 'Thrillers',
};

const ROW_SOURCES: readonly RowSource[] = [
  { id: 'trending', title: 'Trending Now', fetch: (service) => service.getTrending() },
  { id: 'new-releases', title: 'New Releases', fetch: (service) => service.getNewReleases() },
  ...GENRES.map((genre) => ({
    id: genre,
    title: GENRE_TITLES[genre],
    fetch: (service: ContentService) => service.getGenre(genre),
  })),
];

@Service()
export class ContentStore {
  private readonly contentService = inject(ContentService);

  private readonly _rows = signal<ContentRow[]>(
    ROW_SOURCES.map(({ id, title }) => ({ id, title, items: [], status: 'loading' })),
  );

  readonly rows = this._rows.asReadonly();
  readonly featured = computed(
    () => this._rows().find((row) => row.id === 'trending')?.items[0] ?? null,
  );
  readonly isLoading = computed(() => this._rows().every((row) => row.status === 'loading'));
  readonly hasFailed = computed(() => this._rows().every((row) => row.status === 'error'));
  readonly isEmpty = computed(() =>
    this._rows().every((row) => row.status === 'ready' && row.items.length === 0),
  );

  async load(): Promise<void> {
    await Promise.all(ROW_SOURCES.map((source) => this.loadRow(source)));
  }

  private async loadRow({ id, fetch }: RowSource): Promise<void> {
    try {
      const items = await fetch(this.contentService);
      this.patchRow(id, { items, status: 'ready' });
    } catch {
      this.patchRow(id, { status: 'error' });
    }
  }

  private patchRow(id: string, changes: Partial<ContentRow>): void {
    this._rows.update((rows) => rows.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  }
}
