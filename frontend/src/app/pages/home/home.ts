import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product/product.service';
import { CategoryService } from '../../services/category/category.service';
import { CartService } from '../../services/cart/cart.service';
import { Product } from '../../models/product.model';
import { Category } from '../../models/category.model';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-home',
  imports: [CommonModule, FormsModule, Navbar],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Home implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  // State signals
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  searchQuery = signal('');
  selectedCategoryId = signal<number>(0);
  loading = signal(false);
  selectedProduct = signal<Product | null>(null);
  currentPage = signal(1);
  totalPages = signal(1);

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
    this.cartService.addToCart(product);
  }

  viewProductDetails(product: Product) {
    this.selectedProduct.set(product);
  }

  closeProductDetails() {
    this.selectedProduct.set(null);
  }

  getCategoryName(categoryId: number): string {
    const category = this.categories().find(c => c.id === categoryId);
    return category ? category.name : 'Apple';
  }

  getImageUrl(fileName: string | null | undefined): string | null {
    return this.productService.getImageUrl(fileName);
  }
}
