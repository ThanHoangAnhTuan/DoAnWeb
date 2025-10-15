import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product/product.service';
import { CategoryService } from '../../services/category/category.service';
import { AuthService } from '../../services/auth/auth.service';
import { Product } from '../../models/product.model';
import { Category } from '../../models/category.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-home',
  imports: [CommonModule, FormsModule],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Home implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  // State signals
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  cart = signal<CartItem[]>(this.loadCartFromStorage());
  searchQuery = signal('');
  selectedCategoryId = signal<number>(0);
  loading = signal(false);
  selectedProduct = signal<Product | null>(null);
  currentPage = signal(1);
  totalPages = signal(1);
  showCart = signal(false);

  // Computed values
  filteredProducts = computed(() => {
    let filtered = this.products();

    // Filter by category
    const categoryId = this.selectedCategoryId();
    if (categoryId > 0) {
      filtered = filtered.filter(p => p.categoryId === categoryId);
    }

    // Filter by search query
    const query = this.searchQuery().toLowerCase();
    if (query) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        (p.description && p.description.toLowerCase().includes(query))
      );
    }

    return filtered;
  });

  currentCategoryLabel = computed(() => {
    const categoryId = this.selectedCategoryId();
    if (categoryId === 0) {
      return 'All Products';
    }
    const category = this.categories().find(c => c.id === categoryId);
    return category ? category.name : 'All Products';
  });

  cartTotal = computed(() => {
    return this.cart().reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  });

  cartItemCount = computed(() => {
    return this.cart().reduce((sum, item) => sum + item.quantity, 0);
  });

  async ngOnInit() {
    await this.loadInitialData();
  }

  private async loadInitialData() {
    this.loading.set(true);
    try {
      await Promise.all([
        this.loadProducts(),
        this.loadCategories()
      ]);
    } finally {
      this.loading.set(false);
    }
  }

  private loadCartFromStorage(): CartItem[] {
    const stored = localStorage.getItem('cart');
    return stored ? JSON.parse(stored) : [];
  }

  private saveCartToStorage() {
    localStorage.setItem('cart', JSON.stringify(this.cart()));
  }

  async loadProducts() {
    this.productService.getProducts(this.currentPage(), 50).subscribe({
      next: (response) => {
        this.products.set(response.data);
        this.totalPages.set(response.pagination.totalPages);
      },
      error: (error) => {
        console.error('Error loading products:', error);
      }
    });
  }

  async loadCategories() {
    this.categoryService.getCategories(1, 100).subscribe({
      next: (response) => {
        this.categories.set(response.data);
      },
      error: (error) => {
        console.error('Error loading categories:', error);
      }
    });
  }

  onCategoryChange(categoryId: number) {
    this.selectedCategoryId.set(categoryId);
  }

  addToCart(product: Product) {
    const currentCart = this.cart();
    const existingItem = currentCart.find(item => item.product.id === product.id);

    if (existingItem) {
      this.cart.set(
        currentCart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      this.cart.set([...currentCart, { product, quantity: 1 }]);
    }

    this.saveCartToStorage();
  }

  removeFromCart(productId: number) {
    this.cart.set(this.cart().filter(item => item.product.id !== productId));
    this.saveCartToStorage();
  }

  updateQuantity(productId: number, quantity: number) {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.cart.set(
      this.cart().map(item =>
        item.product.id === productId
          ? { ...item, quantity }
          : item
      )
    );
    this.saveCartToStorage();
  }

  viewProductDetails(product: Product) {
    this.selectedProduct.set(product);
  }

  closeProductDetails() {
    this.selectedProduct.set(null);
  }

  toggleCart() {
    this.showCart.update(value => !value);
  }

  async checkout() {
    if (this.cart().length === 0) return;

    // Check if user is authenticated before checkout
    if (!this.authService.isAuthenticated()) {
      alert('Please log in to proceed with checkout');
      this.router.navigate(['/login']);
      return;
    }

    // Update stock for each product in cart
    for (const item of this.cart()) {
      const newStock = (item.product.stock ?? 0) - item.quantity;
      if (newStock >= 0) {
        this.productService.updateProduct(item.product.id!, {
          stock: newStock
        }).subscribe({
          error: (error) => {
            console.error('Error updating stock:', error);
          }
        });
      }
    }

    // Clear cart
    this.cart.set([]);
    this.saveCartToStorage();

    // Show success message
    alert('Order placed successfully!');

    // Reload products to get updated stock
    await this.loadProducts();
  }

  getCategoryName(categoryId: number): string {
    const category = this.categories().find(c => c.id === categoryId);
    return category ? category.name : 'Apple';
  }

  getImageUrl(fileName: string | null | undefined): string | null {
    return this.productService.getImageUrl(fileName);
  }
}
