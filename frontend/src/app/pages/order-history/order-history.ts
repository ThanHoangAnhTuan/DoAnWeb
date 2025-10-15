import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order/order.service';
import { OrderWithDetails } from '../../models/order.model';
import { Navbar } from '../../components/navbar/navbar';

type OrderStatus = 'pending' | 'processing' | 'shipping' | 'completed' | 'cancelled';
type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

@Component({
  selector: 'app-order-history',
  imports: [CommonModule, Navbar],
  templateUrl: './order-history.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderHistory implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  orders = signal<OrderWithDetails[]>([]);
  filteredOrders = computed(() => {
    const search = this.searchTerm().toLowerCase();
    const status = this.filterStatus();

    return this.orders().filter(order => {
      const matchesSearch = !search ||
        order.id?.toString().includes(search) ||
        order.items.some(item => item.productName.toLowerCase().includes(search));

      const matchesStatus = !status || order.orderStatus === status;

      return matchesSearch && matchesStatus;
    });
  });

  searchTerm = signal('');
  filterStatus = signal<OrderStatus | ''>('');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  showDetailsModal = signal(false);
  selectedOrder = signal<OrderWithDetails | null>(null);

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

  closeDetailsModal() {
    this.showDetailsModal.set(false);
    this.selectedOrder.set(null);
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

  getStatusIcon(status: OrderStatus): string {
    const icons: Record<OrderStatus, string> = {
      pending: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
      processing: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
      shipping: 'M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0',
      completed: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
      cancelled: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
    };
    return icons[status];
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

  goHome() {
    this.router.navigate(['/home']);
  }

  canCancelOrder(order: OrderWithDetails): boolean {
    return order.orderStatus === 'pending' || order.orderStatus === 'processing';
  }

  cancelOrder(order: OrderWithDetails) {
    if (!confirm(`Are you sure you want to cancel order #${order.id}?`)) {
      return;
    }

    this.loading.set(true);
    this.orderService.cancelOrder(order.id!).subscribe({
      next: () => {
        this.loadOrders();
        alert('Order cancelled successfully');
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to cancel order:', error);
        alert('Failed to cancel order. Please contact support.');
        this.loading.set(false);
      }
    });
  }
}
