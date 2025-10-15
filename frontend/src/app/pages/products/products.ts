import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../services/product/product.service';
import { CategoryService } from '../../services/category/category.service';
import { Product } from '../../models/product.model';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-products',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './products.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Products implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly fb = inject(FormBuilder);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  filteredProducts = computed(() => {
    const search = this.searchTerm().toLowerCase();
    return this.products().filter(p =>
      p.name.toLowerCase().includes(search) ||
      p.description.toLowerCase().includes(search)
    );
  });

  searchTerm = signal('');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  showModal = signal(false);
  editingProduct = signal<Product | null>(null);
  selectedImage = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  uploadingImage = signal(false);

  productForm = this.fb.group({
    name: ['', [Validators.required]],
    price: [0, [Validators.required, Validators.min(0)]],
    description: ['', [Validators.required]],
    categoryId: [0, [Validators.required]],
    stock: [0, [Validators.required, Validators.min(0)]],
    imageUrl: ['']
  });

  ngOnInit() {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts() {
    this.loading.set(true);
    this.productService.getProducts(this.currentPage(), 10).subscribe({
      next: (response) => {
        this.products.set(response.data);
        this.totalPages.set(response.pagination.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  loadCategories() {
    this.categoryService.getCategories(1, 100).subscribe({
      next: (response) => {
        this.categories.set(response.data);
      }
    });
  }

  onSearch(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  openCreateModal() {
    this.editingProduct.set(null);
    this.productForm.reset();
    this.selectedImage.set(null);
    this.imagePreview.set(null);
    this.showModal.set(true);
  }

  openEditModal(product: Product) {
    this.editingProduct.set(product);
    this.productForm.patchValue(product);
    this.selectedImage.set(null);
    // Get full URL for preview if filename exists
    const imageUrl = product.imageUrl ? this.productService.getImageUrl(product.imageUrl) : null;
    this.imagePreview.set(imageUrl);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.productForm.reset();
    this.selectedImage.set(null);
    this.imagePreview.set(null);
  }

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }

      this.selectedImage.set(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreview.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  removeImage() {
    this.selectedImage.set(null);
    this.imagePreview.set(null);
    this.productForm.patchValue({ imageUrl: '' });
  }

  async onSubmit() {
    if (this.productForm.invalid) return;

    this.loading.set(true);

    try {
      let imageUrl = this.productForm.value.imageUrl || '';

      // Upload image if a new one is selected
      if (this.selectedImage()) {
        this.uploadingImage.set(true);
        const productId = this.editingProduct()?.id;

        await new Promise<void>((resolve, reject) => {
          this.productService.uploadProductImage(this.selectedImage()!, productId).subscribe({
            next: (url) => {
              imageUrl = url;
              this.uploadingImage.set(false);
              resolve();
            },
            error: (error) => {
              this.uploadingImage.set(false);
              console.error('Image upload failed:', error);
              reject(error);
            }
          });
        });
      }

      // Prepare product data with image URL
      const formValue = {
        ...this.productForm.value,
        imageUrl: imageUrl
      } as Product;


      // Create or update product
      const operation = this.editingProduct()
        ? this.productService.updateProduct(this.editingProduct()!.id!, formValue)
        : this.productService.createProduct(formValue);

      operation.subscribe({
        next: () => {
          this.loadProducts();
          this.closeModal();
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Product save failed:', error);
          this.loading.set(false);
        }
      });
    } catch (error) {
      console.error('Error during submit:', error);
      alert('Failed to upload image. Please try again.');
      this.loading.set(false);
    }
  }

  deleteProduct(id: number) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    this.loading.set(true);
    this.productService.deleteProduct(id).subscribe({
      next: () => {
        this.loadProducts();
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadProducts();
    }
  }

  previousPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.loadProducts();
    }
  }

  getCategoryName(categoryId: number): string {
    return this.categories().find(c => c.id === categoryId)?.name || 'Unknown';
  }

  getImageUrl(fileName: string | null | undefined): string | null {
    return this.productService.getImageUrl(fileName);
  }
}
