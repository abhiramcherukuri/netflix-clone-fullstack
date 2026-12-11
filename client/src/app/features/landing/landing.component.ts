import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '@shared/components';
import { AuthStore } from '@core/auth';
import {
  LANDING_HERO,
  LANDING_FEATURES,
  LANDING_FAQS,
  LANDING_FOOTER_LINKS,
  LANDING_FOOTER,
} from './landing.constants';

@Component({
  selector: 'app-landing',
  imports: [NavbarComponent, FormsModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent {
  private readonly authStore = inject(AuthStore);

  readonly email = signal<string>('');
  readonly expandedFaqIndex = signal<number | null>(null);

  // Expose typed constants to the template
  readonly hero = LANDING_HERO;
  readonly features = LANDING_FEATURES;
  readonly faqItems = LANDING_FAQS;
  readonly footerLinks = LANDING_FOOTER_LINKS;
  readonly footer = LANDING_FOOTER;

  onSignIn(): void {
    this.authStore.login({ screenHint: 'login' });
  }

  onGetStarted(): void {
    const emailValue = this.email().trim();
    this.authStore.login({
      emailHint: emailValue || undefined,
      screenHint: 'signup',
    });
  }

  toggleFaq(index: number): void {
    this.expandedFaqIndex.update((current) => (current === index ? null : index));
  }
}
