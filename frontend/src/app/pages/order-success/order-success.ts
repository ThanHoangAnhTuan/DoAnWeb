import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/order/order.service';

@Component({
  selector: 'app-order-success',
  imports: [CommonModule],
  templateUrl: './order-success.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderSuccess implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  orderId = signal<number | null>(null);
  loading = signal(true);
  paymentStatus = signal<string>('pending');
  orderStatus = signal<string>('pending');

  ngOnInit() {
    // Get orderId from query params
    this.route.queryParams.subscribe(params => {
      const id = params['orderId'];
      if (id) {
        this.orderId.set(parseInt(id));
        this.checkPaymentStatus(parseInt(id));
      } else {
        this.loading.set(false);
      }
    });
  }

  checkPaymentStatus(orderId: number) {
    this.orderService.checkPaymentStatus(orderId).subscribe({
      next: (response) => {
        if (response.success) {
          this.paymentStatus.set(response.data.paymentStatus);
          this.orderStatus.set(response.data.orderStatus);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  goToHome() {
    this.router.navigate(['/']);
  }

  goToOrders() {
    this.router.navigate(['/orders']);
  }
}
