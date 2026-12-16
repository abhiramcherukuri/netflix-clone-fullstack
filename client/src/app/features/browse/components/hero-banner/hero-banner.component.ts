import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import type { Content } from '../../content.model';

@Component({
  selector: 'app-hero-banner',
  imports: [NgOptimizedImage],
  template: `
    <section class="hero" aria-labelledby="hero-title">
      <img class="backdrop" [ngSrc]="content().bannerUrl" fill priority alt="" />
      <div class="overlay">
        <h2 class="title" id="hero-title">{{ content().title }}</h2>
        <p class="meta">{{ content().releaseYear }} · {{ content().maturityRating }}</p>
        <p class="description">{{ content().description }}</p>
      </div>
    </section>
  `,
  styles: `
    .hero {
      position: relative;
      min-height: 360px;
      display: flex;
      align-items: flex-end;
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .backdrop {
      object-fit: cover;
    }

    .overlay {
      position: relative;
      width: 100%;
      padding: var(--space-8);
      background: linear-gradient(0deg, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0));
    }

    .title {
      font-size: var(--font-size-hero);
      font-weight: var(--font-weight-bold);
    }

    .meta {
      text-transform: capitalize;
      margin-bottom: var(--space-2);
    }

    .description {
      max-width: 520px;
      font-size: var(--font-size-lg);
    }
  `,
})
export class HeroBannerComponent {
  readonly content = input.required<Content>();
}
