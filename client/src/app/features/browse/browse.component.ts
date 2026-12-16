import { Component, inject } from '@angular/core';
import { ContentRowComponent, LoadingSpinnerComponent, NavbarComponent } from '@shared/components';
import { AuthStore } from '@core/auth';
import { HeroBannerComponent } from './components/hero-banner/hero-banner.component';
import { ContentStore } from './content.store';

@Component({
  selector: 'app-browse',
  imports: [NavbarComponent, ContentRowComponent, HeroBannerComponent, LoadingSpinnerComponent],
  templateUrl: './browse.component.html',
  styleUrl: './browse.component.scss',
})
export class BrowseComponent {
  readonly authStore = inject(AuthStore);
  readonly contentStore = inject(ContentStore);

  constructor() {
    this.loadContent();
  }

  loadContent(): void {
    void this.contentStore.load();
  }

  onSignOut(): void {
    this.authStore.logout();
  }
}
