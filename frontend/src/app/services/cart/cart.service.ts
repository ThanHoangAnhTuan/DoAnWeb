import { Injectable, signal, computed } from '@angular/core';
import { Product } from '../../models/product.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  // State signals
  private readonly cartSignal = signal<CartItem[]>(this.loadCartFromStorage());
  readonly showCart = signal(false);

  // Public readonly cart
  readonly cart = this.cartSignal.asReadonly();

  // Computed values
  readonly cartTotal = computed(() => {
    return this.cart().reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  });

  readonly cartItemCount = computed(() => {
    return this.cart().reduce((sum, item) => sum + item.quantity, 0);
  });

  private loadCartFromStorage(): CartItem[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }
    const stored = localStorage.getItem('cart');
    return stored ? JSON.parse(stored) : [];
  }

  private saveCartToStorage() {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    localStorage.setItem('cart', JSON.stringify(this.cart()));
  }

  addToCart(product: Product) {
    const currentCart = this.cart();
    const existingItem = currentCart.find(item => item.product.id === product.id);

    if (existingItem) {
      this.cartSignal.set(
        currentCart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      this.cartSignal.set([...currentCart, { product, quantity: 1 }]);
    }

    this.saveCartToStorage();
  }

  removeFromCart(productId: number) {
    this.cartSignal.set(this.cart().filter(item => item.product.id !== productId));
    this.saveCartToStorage();
  }

  updateQuantity(productId: number, quantity: number) {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.cartSignal.set(
      this.cart().map(item =>
        item.product.id === productId
          ? { ...item, quantity }
          : item
      )
    );
    this.saveCartToStorage();
  }

  toggleCart() {
    this.showCart.update(value => !value);
  }

  clearCart() {
    this.cartSignal.set([]);
    this.saveCartToStorage();
  }
}
