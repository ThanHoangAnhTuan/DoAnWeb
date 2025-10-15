import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrderService } from '../../services/order/order.service';
import { OrderWithDetails } from '../../models/order.model';

type OrderStatus = 'pending' | 'processing' | 'shipping' | 'completed' | 'cancelled';
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

@Component({
  selector: 'app-orders',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './orders.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Orders implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly fb = inject(FormBuilder);

  orders = signal<OrderWithDetails[]>([]);
  filteredOrders = computed(() => {
    const search = this.searchTerm().toLowerCase();
    const status = this.filterStatus();
    const paymentFilter = this.filterPaymentStatus();

    return this.orders().filter(order => {
      const matchesSearch = !search ||
        order.customerName.toLowerCase().includes(search) ||
        order.customerEmail.toLowerCase().includes(search) ||
        order.customerPhone.includes(search) ||
        order.id?.toString().includes(search);

      const matchesStatus = !status || order.orderStatus === status;
      const matchesPayment = !paymentFilter || order.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  });

  searchTerm = signal('');
  filterStatus = signal<OrderStatus | ''>('');
  filterPaymentStatus = signal<PaymentStatus | ''>('');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  showDetailsModal = signal(false);
  showUpdateModal = signal(false);
  selectedOrder = signal<OrderWithDetails | null>(null);

  statusForm = this.fb.group({
    orderStatus: ['', [Validators.required]]
  });

  orderStatuses: { value: OrderStatus; label: string; color: string }[] = [
    { value: 'pending', label: 'Pending', color: 'bg-gray-100 text-gray-800' },
    { value: 'processing', label: 'Processing', color: 'bg-blue-100 text-blue-800' },
    { value: 'shipping', label: 'Shipping', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
  ];

  paymentStatuses: { value: PaymentStatus; label: string; color: string }[] = [
    { value: 'pending', label: 'Pending', color: 'bg-gray-100 text-gray-800' },
    { value: 'paid', label: 'Paid', color: 'bg-green-100 text-green-800' },
    { value: 'failed', label: 'Failed', color: 'bg-red-100 text-red-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
  ];

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    this.loading.set(true);
    this.orderService.getOrders(this.currentPage(), 20).subscribe({
      next: (response) => {
        const ordersData = response.data.map((order: any) => ({
          ...order,
          items: []
        }));
        this.orders.set(ordersData);
        this.totalPages.set(response.pagination.totalPages);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to load orders:', error);
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  onStatusFilterChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as OrderStatus | '';
    this.filterStatus.set(value);
  }

  onPaymentFilterChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as PaymentStatus | '';
    this.filterPaymentStatus.set(value);
  }

  openDetailsModal(order: OrderWithDetails) {
    this.loading.set(true);
    this.orderService.getOrderById(order.id!).subscribe({
      next: (response) => {
        this.selectedOrder.set(response.data);
        this.showDetailsModal.set(true);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to load order details:', error);
        this.loading.set(false);
      }
    });
  }

  openUpdateModal(order: OrderWithDetails) {
    this.selectedOrder.set(order);
    this.statusForm.patchValue({ orderStatus: order.orderStatus });
    this.showUpdateModal.set(true);
  }

  closeDetailsModal() {
    this.showDetailsModal.set(false);
    this.selectedOrder.set(null);
  }

  closeUpdateModal() {
    this.showUpdateModal.set(false);
    this.selectedOrder.set(null);
    this.statusForm.reset();
  }

  updateOrderStatus() {
    if (this.statusForm.invalid || !this.selectedOrder()) return;

    this.loading.set(true);
    const orderId = this.selectedOrder()!.id!;
    const newStatus = this.statusForm.value.orderStatus!;

    this.orderService.updateOrderStatus(orderId, newStatus).subscribe({
      next: () => {
        this.loadOrders();
        this.closeUpdateModal();
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to update order status:', error);
        alert('Failed to update order status. Please try again.');
        this.loading.set(false);
      }
    });
  }

  cancelOrder(order: OrderWithDetails) {
    if (!confirm(`Are you sure you want to cancel order #${order.id}? This will restore the product stock.`)) {
      return;
    }

    this.loading.set(true);
    this.orderService.cancelOrder(order.id!).subscribe({
      next: () => {
        this.loadOrders();
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to cancel order:', error);
        alert('Failed to cancel order. Please try again.');
        this.loading.set(false);
      }
    });
  }

  getStatusBadgeClass(status: OrderStatus): string {
    return this.orderStatuses.find(s => s.value === status)?.color || 'bg-gray-100 text-gray-800';
  }

  getPaymentBadgeClass(status: PaymentStatus): string {
    return this.paymentStatuses.find(s => s.value === status)?.color || 'bg-gray-100 text-gray-800';
  }

  getStatusLabel(status: OrderStatus): string {
    return this.orderStatuses.find(s => s.value === status)?.label || status;
  }

  getPaymentLabel(status: PaymentStatus): string {
    return this.paymentStatuses.find(s => s.value === status)?.label || status;
  }

  formatDate(date: Date | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadOrders();
    }
  }

  previousPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.loadOrders();
    }
  }
}
