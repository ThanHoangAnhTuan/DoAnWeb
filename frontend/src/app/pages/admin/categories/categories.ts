import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CategoryService } from '../../../services/category/category.service';
import { Category } from '../../../models/category.model';

@Component({
  selector: 'app-categories',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './categories.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Categories implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly fb = inject(FormBuilder);

  categories = signal<Category[]>([]);
  filteredCategories = computed(() => {
    const search = this.searchTerm().toLowerCase();
    return this.categories().filter(c =>
      c.name.toLowerCase().includes(search)
    );
  });

  searchTerm = signal('');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  showModal = signal(false);
  editingCategory = signal<Category | null>(null);

  categoryForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]]
  });

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.loading.set(true);
    this.categoryService.getCategories(this.currentPage(), 10).subscribe({
      next: (response) => {
        this.categories.set(response.data);
        this.totalPages.set(response.pagination.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  openCreateModal() {
    this.editingCategory.set(null);
    this.categoryForm.reset();
    this.showModal.set(true);
  }

  openEditModal(category: Category) {
    this.editingCategory.set(category);
    this.categoryForm.patchValue(category);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.categoryForm.reset();
  }

  onSubmit() {
    if (this.categoryForm.invalid) return;

    const formValue = this.categoryForm.value as Category;
    this.loading.set(true);

    const operation = this.editingCategory()
      ? this.categoryService.updateCategory(this.editingCategory()!.id!, formValue)
      : this.categoryService.createCategory(formValue);

    operation.subscribe({
      next: () => {
        this.loadCategories();
        this.closeModal();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  deleteCategory(id: number) {
    if (!confirm('Are you sure you want to delete this category?')) return;

    this.loading.set(true);
    this.categoryService.deleteCategory(id).subscribe({
      next: () => {
        this.loadCategories();
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadCategories();
    }
  }

  previousPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.loadCategories();
    }
  }
}
