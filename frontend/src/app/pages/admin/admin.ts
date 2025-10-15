import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-admin',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './admin.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Admin {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  // Auth state from service
  readonly currentUser = this.authService.currentUser;
  readonly userRole = this.authService.userRole;

  // UI state
  showUserMenu = signal(false);

  // Computed values
  readonly userDisplayName = computed(() => {
    const user = this.currentUser();
    if (!user) return 'User';

    const metadata = user.user_metadata as { displayName?: string };
    if (metadata?.displayName) return metadata.displayName;

    return user.email?.split('@')[0] || 'User';
  });

  readonly userInitials = computed(() => {
    const displayName = this.userDisplayName();
    const names = displayName.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return displayName.substring(0, 2).toUpperCase();
  });

  toggleUserMenu() {
    this.showUserMenu.update(v => !v);
  }

  closeUserMenu() {
    this.showUserMenu.set(false);
  }

  signOut() {
    this.closeUserMenu();
    this.authService.signOut().subscribe({
      next: () => {
        this.router.navigate(['/home']);
      },
      error: (error) => {
        console.error('Sign out error:', error);
      }
    });
  }
}
