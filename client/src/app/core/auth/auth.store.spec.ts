import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

describe('AuthStore.expireSession', () => {
  it('signs the user out and starts one sign-in', async () => {
    const authService = {
      getUser: vi.fn().mockResolvedValue({ id: '1', name: 'Test' }),
      initiateLogin: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: { url: '/browse' } },
      ],
    });
    const store = TestBed.inject(AuthStore);
    await store.initSession();

    store.expireSession();
    store.expireSession();

    expect(store.isLoggedIn()).toBe(false);
    expect(authService.initiateLogin).toHaveBeenCalledExactlyOnceWith({ returnUrl: '/browse' });
  });
});
