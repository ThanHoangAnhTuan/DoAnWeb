import { Injectable, signal, computed } from '@angular/core';
import { Observable, from } from 'rxjs';
import {
  SupabaseClient,
  User,
  Session,
  SignUpWithPasswordCredentials,
  SignInWithPasswordCredentials,
  AuthResponse,
  Provider,
  OAuthResponse,
  UserResponse,
  AuthError
} from '@supabase/supabase-js';
import { getSupabaseClient } from '../../config/supabase.config';

// Define custom metadata interface
export interface UserMetadata {
  displayName?: string;
  avatarUrl?: string;
  phoneNumber?: string;
  [key: string]: unknown; // Allow additional fields
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly supabase = getSupabaseClient();

  // Signal-based state management
  private readonly currentUserSignal = signal<User | null>(null);
  private readonly sessionSignal = signal<Session | null>(null);

  // Public readonly signals
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly session = this.sessionSignal.asReadonly();

  // Computed signals
  readonly isAuthenticated = computed(() => !!this.session());
  readonly accessToken = computed(() => this.session()?.access_token ?? null);
  readonly refreshToken = computed(() => this.session()?.refresh_token ?? null);
  readonly isEmailVerified = computed(() => this.currentUser()?.email_confirmed_at != null);

  constructor() {
    // Initialize session
    this.initializeAuth();

    // Listen to auth state changes
    // Note: No cleanup needed - root services live for the entire app lifetime
    this.supabase.auth.onAuthStateChange((event, session) => {
      this.sessionSignal.set(session);
      this.currentUserSignal.set(session?.user || null);
    });
  }

  /**
   * Initialize authentication by checking for existing session
   * Uses fire-and-forget pattern since we can't await in constructor
   */
  private initializeAuth(): void {
    void this.supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Failed to initialize auth session:', error);
        return;
      }
      this.sessionSignal.set(session);
      this.currentUserSignal.set(session?.user || null);
    });
  }

  /**
   * Check if current session is expired
   */
  isSessionExpired(): boolean {
    const sessionValue = this.session();
    if (!sessionValue?.expires_at) return true;
    return Date.now() / 1000 >= sessionValue.expires_at;
  }

  /**
   * Sign up a new user with email and password
   * @param credentials - Sign up credentials
   */
  signUp(credentials: SignUpWithPasswordCredentials): Observable<AuthResponse> {
    return from(this.supabase.auth.signUp(credentials));
  }

  /**
   * Sign in with email and password
   * @param credentials - Sign in credentials
   */
  signIn(credentials: SignInWithPasswordCredentials): Observable<AuthResponse> {
    return from(this.supabase.auth.signInWithPassword(credentials));
  }

  /**
   * Sign in with OAuth provider (Google, GitHub, etc.)
   * @param provider - OAuth provider name
   * @param redirectTo - Optional redirect URL after OAuth
   */
  signInWithOAuth(provider: Provider, redirectTo?: string): Observable<OAuthResponse> {
    return from(
      this.supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectTo ?? window.location.origin
        }
      })
    );
  }

  /**
   * Sign out the current user
   */
  signOut(): Observable<{ error: AuthError | null }> {
    return from(this.supabase.auth.signOut());
  }

  /**
   * Send password reset email
   * @param email - User email address
   * @param redirectTo - Optional redirect URL after password reset
   */
  resetPassword(email: string, redirectTo?: string): Observable<{ error: AuthError | null }> {
    return from(
      this.supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo ?? `${window.location.origin}/reset-password`
      })
    );
  }

  /**
   * Update user password
   * @param newPassword - New password
   */
  updatePassword(newPassword: string): Observable<UserResponse> {
    return from(this.supabase.auth.updateUser({ password: newPassword }));
  }

  /**
   * Update user metadata
   * @param metadata - User metadata to update
   */
  updateUserMetadata(metadata: UserMetadata): Observable<UserResponse> {
    return from(this.supabase.auth.updateUser({ data: metadata }));
  }

  /**
   * Refresh the current session
   */
  refreshSession(): Observable<AuthResponse> {
    return from(this.supabase.auth.refreshSession());
  }
}
