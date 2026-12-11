import { Component, input, output, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONFIG } from '@constants/app.constants';

export interface NavbarUser {
  name?: string;
  email?: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  readonly brandName = APP_CONFIG.BRAND_NAME;

  /**
   * 'guest' mode renders Netflix logo + 'Sign In' button.
   * 'authenticated' mode renders browsing links, search, notifications, profile menu.
   */
  readonly mode = input<'guest' | 'authenticated'>('guest');
  readonly user = input<NavbarUser | null>(null);

  /**
   * Output events emitted on user action
   */
  readonly signInClick = output<void>();
  readonly signOutClick = output<void>();

  /**
   * Local UI state for avatar dropdown
   */
  readonly isProfileMenuOpen = signal<boolean>(false);

  /**
   * Computes 2-letter initials for user avatar badge
   */
  readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser?.name) return 'N';
    return currentUser.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  });

  toggleProfileMenu(): void {
    this.isProfileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  onSignOut(): void {
    this.closeProfileMenu();
    this.signOutClick.emit();
  }
}
