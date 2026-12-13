import { TestBed } from '@angular/core/testing';
import { ContentRowComponent } from './content-row.component';

const item = (id: string, title: string) => ({
  _id: id,
  title,
  thumbnailUrl: `/posters/${id}.svg`,
  releaseYear: 2025,
  maturityRating: 'teen',
});

describe('ContentRowComponent', () => {
  it('shows a keyboard reachable card with alt text for each item', async () => {
    const fixture = TestBed.createComponent(ContentRowComponent);
    fixture.componentRef.setInput('headingId', 'row-test');
    fixture.componentRef.setInput('title', 'Trending Now');
    fixture.componentRef.setInput('items', [item('a', 'Tandem'), item('b', 'Mirrorwater')]);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    const cards = element.querySelectorAll('article[tabindex="0"]');

    expect(cards.length).toBe(2);
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('Poster for Tandem');
  });
});
