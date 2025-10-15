import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';
import { Product, CartItem } from '../../models/product.model';

@Component({
  selector: 'app-home',
  imports: [FormsModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Home implements OnInit {
  private productService = inject(ProductService);
  private authService = inject(AuthService);
  private router = inject(Router);

  protected products = signal<Product[]>([]);
  protected cart = signal<CartItem[]>(this.loadCartFromStorage());
  protected searchQuery = signal('');
  protected selectedCategory = signal<string>('all');
  protected loading = signal(false);
  protected selectedProduct = signal<Product | null>(null);

  // Categories for filtering
  protected categories = [
    { value: 'all', label: 'All Products' },
    { value: 'MacBook', label: 'MacBook' },
    { value: 'iPhone', label: 'iPhone' },
    { value: 'iPad', label: 'iPad' },
    { value: 'Apple Watch', label: 'Apple Watch' },
    { value: 'AirPods', label: 'AirPods' },
    { value: 'Mac', label: 'Mac' },
    { value: 'Accessories', label: 'Accessories' },
  ];

  protected filteredProducts = computed(() => {
    let filtered = this.products();

    // Filter by category
    if (this.selectedCategory() !== 'all') {
      filtered = filtered.filter(p => p.category === this.selectedCategory());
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

  // Get current category label for display
  protected currentCategoryLabel = computed(() => {
    const category = this.selectedCategory();
    if (category === 'all') {
      return 'All Products';
    }
    const found = this.categories.find(c => c.value === category);
    return found ? found.label : 'All Products';
  });

  protected cartTotal = computed(() => {
    return this.cart().reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  });

  protected cartItemCount = computed(() => {
    return this.cart().reduce((sum, item) => sum + item.quantity, 0);
  });

  async ngOnInit() {
    await this.loadProducts();
  }

  private loadCartFromStorage(): CartItem[] {
    const stored = localStorage.getItem('cart');
    return stored ? JSON.parse(stored) : [];
  }

  private saveCartToStorage() {
    localStorage.setItem('cart', JSON.stringify(this.cart()));
  }

  async loadProducts() {
    this.loading.set(true);
    const { data } = await this.productService.getAll();
    if (data) {
      this.products.set(data);
    }
    this.loading.set(false);
  }

  async searchProducts() {
    if (!this.searchQuery()) {
      await this.loadProducts();
      return;
    }

    this.loading.set(true);
    const { data } = await this.productService.search(this.searchQuery());
    if (data) {
      this.products.set(data);
    }
    this.loading.set(false);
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

    // Save to localStorage
    this.saveCartToStorage();
  }

  removeFromCart(productId: string) {
    this.cart.set(this.cart().filter(item => item.product.id !== productId));
    this.saveCartToStorage();
  }

  updateQuantity(productId: string, quantity: number) {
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

  async checkout() {
    if (this.cart().length === 0) return;

    // Check if user is authenticated before checkout
    if (!this.authService.currentUser()) {
      alert('Vui lòng đăng nhập để thanh toán');
      this.router.navigate(['/login']);
      return;
    }

    // Update stock for each product in cart
    for (const item of this.cart()) {
      if (item.product.id) {
        await this.productService.updateStock(item.product.id, item.quantity);
      }
    }

    // Clear cart
    this.cart.set([]);

    // Show success message
    alert('Đặt hàng thành công!');

    // Reload products to get updated stock
    await this.loadProducts();
  }

  // Helper method to get category slug for styling
  getCategorySlug(category: string | undefined): string {
    if (!category) return 'default';
    return category.toLowerCase().replace(/\s+/g, '-');
  }
}