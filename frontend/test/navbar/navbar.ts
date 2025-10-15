import { Component, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Navbar {
  private authService = inject(AuthService);
  private router = inject(Router);

  protected currentUser = this.authService.currentUser;
  protected isAuthenticated = this.authService.isAuthenticated;

  protected isAdmin = computed(() => this.authService.isAdmin());
  protected isEmployee = computed(() => this.authService.isEmployee());
  protected isCustomer = computed(() => this.authService.isCustomer());

  async logout() {
    await this.authService.signOut();
  }
}