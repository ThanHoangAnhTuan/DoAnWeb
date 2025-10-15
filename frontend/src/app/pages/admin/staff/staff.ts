import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EmployeeService } from '../../../services/employee/employee.service';
import { Employee } from '../../../models/employee.model';
import { UserRole, ROLES } from '../../../models/role.model';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-staff',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './staff.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Staff implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly fb = inject(FormBuilder);

  employees = signal<Employee[]>([]);
  filteredEmployees = computed(() => {
    const search = this.searchTerm().toLowerCase();
    return this.employees().filter(e =>
      e.name.toLowerCase().includes(search) ||
      e.email.toLowerCase().includes(search)
    );
  });

  searchTerm = signal('');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  showModal = signal(false);
  editingEmployee = signal<Employee | null>(null);
  showPassword = signal(false);

  roles = [ROLES.ADMIN, ROLES.STAFF];

  employeeForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    role: [ROLES.STAFF, [Validators.required]],
    password: ['', [Validators.minLength(6)]]
  });

  ngOnInit() {
    this.loadEmployees();
  }

  togglePasswordVisibility() {
    this.showPassword.update(value => !value);
  }

  loadEmployees() {
    this.loading.set(true);
    this.employeeService.getEmployees(this.currentPage(), 10).subscribe({
      next: (response) => {
        this.employees.set(response.data);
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
    this.editingEmployee.set(null);
    this.employeeForm.reset({ role: ROLES.STAFF });
    this.employeeForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.employeeForm.get('password')?.updateValueAndValidity();
    this.showModal.set(true);
  }

  openEditModal(employee: Employee) {
    this.editingEmployee.set(employee);
    this.employeeForm.patchValue(employee);
    this.employeeForm.get('password')?.clearValidators();
    this.employeeForm.get('password')?.setValidators([Validators.minLength(6)]);
    this.employeeForm.get('password')?.updateValueAndValidity();
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.employeeForm.reset();
  }

  onSubmit() {
    if (this.employeeForm.invalid) return;

    const formValue = this.employeeForm.value as any;
    if (this.editingEmployee() && !formValue.password) {
      delete formValue.password;
    }

    this.loading.set(true);

    const operation = this.editingEmployee()
      ? this.employeeService.updateEmployee(this.editingEmployee()!.id!, formValue)
      : this.employeeService.createEmployee(formValue);

    operation.subscribe({
      next: () => {
        this.loadEmployees();
        this.closeModal();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  deleteEmployee(id: string) {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    this.loading.set(true);
    this.employeeService.deleteEmployee(id).subscribe({
      next: () => {
        this.loadEmployees();
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadEmployees();
    }
  }

  previousPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.loadEmployees();
    }
  }
}
