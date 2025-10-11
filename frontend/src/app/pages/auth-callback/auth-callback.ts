import { Component, ChangeDetectionStrategy, inject, effect, OnInit, DestroyRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';

/**
 * Callback component for OAuth authentication flows
 * Handles redirect after OAuth provider authentication
 * Automatically redirects to home if authenticated, or to login after timeout
 */
@Component({
  selector: 'app-auth-callback',
  imports: [],
  templateUrl: './auth-callback.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthCallback implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly REDIRECT_TIMEOUT = 5000; // 5 seconds

  /**
   * Watch for auth state changes and redirect when authenticated
   * This effect automatically cleans up when the component is destroyed
   */
  private readonly authStateEffect = effect(() => {
    const isAuthenticated = this.authService.isAuthenticated();

    if (isAuthenticated) {
      void this.router.navigate(['/home']);
    }
  });

  async ngOnInit(): Promise<void> {
    // Wait for auth service to complete initialization
    // This ensures we have the latest session state from Supabase
    await this.authService.waitForInitialization();

    // Fallback: if after timeout still no session, redirect to login
    // This handles cases where OAuth callback failed or was cancelled
    const timeoutId = setTimeout(() => {
      if (!this.authService.isAuthenticated()) {
        void this.router.navigate(['/login']);
      }
    }, this.REDIRECT_TIMEOUT);

    // Cleanup timeout on component destruction to prevent memory leaks
    this.destroyRef.onDestroy(() => {
      clearTimeout(timeoutId);
    });
  }
}
