import { Component, inject, OnInit } from '@angular/core';
import { LoadingSpinnerComponent } from '@shared/components';
import { AuthStore } from '@core/auth';

@Component({
  selector: 'app-auth-callback',
  imports: [LoadingSpinnerComponent],
  templateUrl: './callback.component.html',
  styleUrl: './callback.component.scss',
})
export class CallbackComponent implements OnInit {
  private readonly authStore = inject(AuthStore);

  readonly statusMessage = 'Loading your Netflix experience...';

  async ngOnInit(): Promise<void> {
    await this.authStore.handleCallback();
  }
}
