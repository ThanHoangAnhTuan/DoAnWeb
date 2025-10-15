import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../../services/cart/cart.service';
import { ProductService } from '../../services/product/product.service';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-cart',
  imports: [CommonModule, Navbar],
  templateUrl: './cart.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Cart {
  private readonly cartService = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);

  // Cart state from service
  readonly cart = this.cartService.cart;
  readonly cartTotal = this.cartService.cartTotal;
  readonly cartItemCount = this.cartService.cartItemCount;

  // Computed values
  readonly isEmpty = computed(() => this.cart().length === 0);

  updateQuantity(productId: number, quantity: number) {
    this.cartService.updateQuantity(productId, quantity);
  }

  removeFromCart(productId: number) {
    this.cartService.removeFromCart(productId);
  }

  clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
      this.cartService.clearCart();
    }
  }

  continueShopping() {
    this.router.navigate(['/home']);
  }

  proceedToCheckout() {
    if (this.cart().length === 0) return;
    this.router.navigate(['/checkout']);
  }

  getImageUrl(fileName: string | null | undefined): string | null {
    return this.productService.getImageUrl(fileName);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }
}
