import { Component, input } from '@angular/core';
import { type CardItem, ContentCardComponent } from '../content-card/content-card.component';

export type RowItem = CardItem & { _id: string };

@Component({
  selector: 'app-content-row',
  imports: [ContentCardComponent],
  template: `
    <section [attr.aria-labelledby]="headingId()">
      <h2 class="heading" [id]="headingId()">{{ title() }}</h2>
      <ul class="track">
        @for (item of items(); track item._id) {
          <li class="slot"><app-content-card [content]="item" /></li>
        }
      </ul>
    </section>
  `,
  styles: `
    .heading {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      margin-bottom: var(--space-2);
    }

    .track {
      display: flex;
      gap: var(--space-3);
      overflow-x: auto;
      list-style: none;
      /* Room for the focus outline and the hover lift */
      padding: var(--space-2) var(--space-1) var(--space-3);
      scroll-snap-type: x proximity;
      scrollbar-width: thin;
      scrollbar-color: var(--color-border) transparent;
    }

    .slot {
      flex: 0 0 auto;
      scroll-snap-align: start;
    }
  `,
})
export class ContentRowComponent {
  readonly headingId = input.required<string>();
  readonly title = input.required<string>();
  readonly items = input.required<readonly RowItem[]>();
}
