import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Genre } from '@constants/content.constants';
import type { Content } from './content.model';

const CONTENT_URL = '/api/v1/content';

@Service()
export class ContentService {
  private readonly http = inject(HttpClient);

  getTrending(): Promise<Content[]> {
    return this.getRow('/trending');
  }

  getNewReleases(): Promise<Content[]> {
    return this.getRow('/new-releases');
  }

  getGenre(genre: Genre): Promise<Content[]> {
    return this.getRow(`/genre/${genre}`);
  }

  private async getRow(path: string): Promise<Content[]> {
    const response = await firstValueFrom(
      this.http.get<{ data: Content[] }>(`${CONTENT_URL}${path}`),
    );
    return response.data;
  }
}
