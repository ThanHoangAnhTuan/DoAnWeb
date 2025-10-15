import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth/auth.service';
import { CartService } from '../../services/cart/cart.service';

@Component({
  selector: 'app-navbar',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Navbar {
  private readonly authService = inject(AuthService);
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  // Auth state from service
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly currentUser = this.authService.currentUser;
  readonly userRole = this.authService.userRole;

  // Cart state from service
  readonly cartItemCount = this.cartService.cartItemCount;

  // UI state
  showMobileMenu = signal(false);
  showUserMenu = signal(false);

  // Computed values
  readonly userDisplayName = computed(() => {
    const user = this.currentUser();
    if (!user) return null;

    // Try to get display name from metadata
    const metadata = user.user_metadata as { displayName?: string };
    if (metadata?.displayName) return metadata.displayName;

    // Fallback to email
    return user.email?.split('@')[0] || 'User';
  });

  readonly userInitials = computed(() => {
    const displayName = this.userDisplayName();
    if (!displayName) return 'U';

    const names = displayName.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return displayName.substring(0, 2).toUpperCase();
  });

  readonly isAdmin = computed(() => this.userRole() === 'admin');
  readonly isStaff = computed(() => {
    const role = this.userRole();
    return role === 'admin' || role === 'staff';
  });

  toggleMobileMenu() {
    this.showMobileMenu.update(v => !v);
    if (this.showMobileMenu()) {
      this.showUserMenu.set(false);
    }
  }

  toggleUserMenu() {
    this.showUserMenu.update(v => !v);
    if (this.showUserMenu()) {
      this.showMobileMenu.set(false);
    }
  }

  closeMobileMenu() {
    this.showMobileMenu.set(false);
  }

  closeUserMenu() {
    this.showUserMenu.set(false);
  }

  closeAllMenus() {
    this.showMobileMenu.set(false);
    this.showUserMenu.set(false);
  }

  navigateToLogin() {
    this.closeAllMenus();
    this.router.navigate(['/login']);
  }

  navigateToRegister() {
    this.closeAllMenus();
    this.router.navigate(['/register']);
  }

  navigateToOrderHistory() {
    this.closeAllMenus();
    this.router.navigate(['/order-history']);
  }

  navigateToStaffPanel() {
    this.closeAllMenus();
    this.router.navigate(['/staff']);
  }

  navigateToAdminPanel() {
    this.closeAllMenus();
    this.router.navigate(['/admin']);
  }

  navigateToCart() {
    this.closeAllMenus();
    this.router.navigate(['/cart']);
  }

  signOut() {
    this.closeAllMenus();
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
