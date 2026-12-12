import { TestBed } from '@angular/core/testing';
import type { Content } from './content.model';
import { ContentService } from './content.service';
import { ContentStore } from './content.store';

const item = { _id: '1', title: 'Tandem' } as Content;

describe('ContentStore', () => {
  it('keeps the other rows when one fails', async () => {
    const service = {
      getTrending: vi.fn().mockResolvedValue([item]),
      getNewReleases: vi.fn().mockRejectedValue(new Error('down')),
      getGenre: vi.fn().mockResolvedValue([]),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: ContentService, useValue: service }],
    });
    const store = TestBed.inject(ContentStore);

    await store.load();

    expect(store.featured()).toEqual(item);
    expect(store.rows().find((row) => row.id === 'new-releases')?.status).toBe('error');
    expect(store.hasFailed()).toBe(false);
  });
});
