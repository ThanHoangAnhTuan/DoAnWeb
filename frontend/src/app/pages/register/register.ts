import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Register {
  private fb = new FormBuilder();
  private authService = inject(AuthService);

  showPassword = signal(false);
  showConfirmPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  registerForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, {
    validators: this.passwordMatchValidator
  });

  togglePasswordVisibility() {
    this.showPassword.update(value => !value);
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword.update(value => !value);
  }

  /**
   * Custom validator to check if password and confirmPassword match
   */
  private passwordMatchValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    if (password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    // Clear the error if passwords match
    if (confirmPassword.hasError('passwordMismatch')) {
      confirmPassword.setErrors(null);
    }

    return null;
  }

  onSubmit() {
    if (this.registerForm.invalid) {
      return;
    }

    const { fullName, email, password } = this.registerForm.value;

    if (!email || !password || !fullName) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.authService.signUp({
      email,
      password,
      options: {
        emailRedirectTo: "http://localhost:4200/login",
        data: {
          displayName: fullName
        }
      }
    }).subscribe({
      next: (response) => {
        this.isLoading.set(false);

        if (response.error) {
          this.errorMessage.set(response.error.message || 'Registration failed. Please try again.');
          return;
        }

        if (response.data.user) {
          // Registration successful - show email confirmation message
          this.successMessage.set('Registration successful! Please check your email to confirm your account.');
          // Reset the form
          this.registerForm.reset();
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
    this.successMessage.set(null);

    this.authService.signInWithOAuth('google').subscribe({
      next: (response) => {
        if (response.error) {
          this.errorMessage.set(response.error.message || 'Google sign-in failed. Please try again.');
        }
        // Note: The user will be redirected to Google's OAuth page
        // After successful authentication, they'll be redirected back to the specified URL
      },
      error: (error) => {
        this.errorMessage.set(error.message || 'An unexpected error occurred with Google sign-in.');
      }
    });
  }
}
