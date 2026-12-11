import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthStore } from '@core/auth';
import { App } from './app';

describe('App', () => {
  const initSession = vi.fn().mockResolvedValue(false);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: AuthStore, useValue: { initSession } }],
    }).compileComponents();
  });

  it('restores the session on startup', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(initSession).toHaveBeenCalledOnce();
  });
});
