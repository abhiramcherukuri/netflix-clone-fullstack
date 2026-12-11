import { Component, computed, inject } from '@angular/core';
import { NavbarComponent } from '@shared/components';
import { AuthStore } from '@core/auth';

@Component({
  selector: 'app-browse',
  imports: [NavbarComponent],
  templateUrl: './browse.component.html',
  styleUrl: './browse.component.scss',
})
export class BrowseComponent {
  readonly authStore = inject(AuthStore);

  readonly plan = computed(() => this.authStore.user()?.subscription?.plan ?? 'none');
  readonly isSubscribed = computed(() => this.authStore.user()?.subscription?.status === 'active');

  onSignOut(): void {
    this.authStore.logout();
  }
}
