import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Login {
  private fb = new FormBuilder();
  private authService = inject(AuthService);
  private router = inject(Router);

  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  togglePasswordVisibility() {
    this.showPassword.update(value => !value);
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    const { email, password } = this.loginForm.value;

    if (!email || !password) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.signIn({ email, password }).subscribe({
      next: (response) => {
        this.isLoading.set(false);

        if (response.error) {
          this.errorMessage.set(response.error.message || 'Login failed. Please check your credentials.');
          return;
        }

        if (response.data.user && response.data.session) {
          // Login successful - redirect to home
          void this.router.navigate(['/home']);
        }
      },
      error: (error) => {
        this.isLoading.set(false);
        this.errorMessage.set(error.message || 'An unexpected error occurred. Please try again.');
      }
    });
  }

  /**
   * Sign in with Google OAuth
   */
  signInWithGoogle() {
    this.errorMessage.set(null);

    this.authService.signInWithOAuth('google', 'http://localhost:4200/home').subscribe({
      next: (response) => {
        if (response.error) {
          this.errorMessage.set(response.error.message || 'Google sign-in failed. Please try again.');
        }
        // Note: The user will be redirected to Google's OAuth page
        // After successful authentication, they'll be redirected back to the home page
      },
      error: (error) => {
        this.errorMessage.set(error.message || 'An unexpected error occurred with Google sign-in.');
      }
    });
  }
}
