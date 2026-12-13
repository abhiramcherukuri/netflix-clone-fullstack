import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';

export interface CardItem {
  title: string;
  thumbnailUrl: string;
  releaseYear: number;
  maturityRating: string;
}

@Component({
  selector: 'app-content-card',
  imports: [NgOptimizedImage],
  template: `
    <article class="card" tabindex="0" [attr.aria-label]="content().title">
      <img
        class="poster"
        [ngSrc]="content().thumbnailUrl"
        width="300"
        height="450"
        [alt]="'Poster for ' + content().title"
      />
      <h3 class="title">{{ content().title }}</h3>
      <p class="meta">{{ content().releaseYear }} · {{ content().maturityRating }}</p>
    </article>
  `,
  styles: `
    .card {
      width: 180px;
      border-radius: var(--radius-md);
      transition: transform var(--transition-base);
    }

    .card:hover,
    .card:focus-visible {
      transform: translateY(-4px);
    }

    .poster {
      display: block;
      width: 100%;
      height: auto;
      border-radius: var(--radius-md);
    }

    .title {
      margin-top: var(--space-2);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
    }

    .meta {
      font-size: var(--font-size-xs);
      color: var(--color-text-muted);
      text-transform: capitalize;
    }

    @media (prefers-reduced-motion: reduce) {
      .card {
        transition: none;
      }
    }
  `,
})
export class ContentCardComponent {
  readonly content = input.required<CardItem>();
}
