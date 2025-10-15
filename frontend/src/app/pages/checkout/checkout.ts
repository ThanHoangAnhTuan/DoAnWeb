import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrderService } from '../../services/order/order.service';
import { ProductService } from '../../services/product/product.service';
import { CreateOrderRequest } from '../../models/order.model';

interface CartItem {
  product: {
    id?: number;
    name: string;
    price: number;
    imageUrl?: string;
  };
  quantity: number;
}

@Component({
  selector: 'app-checkout',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './checkout.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Checkout implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly productService = inject(ProductService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  cart = signal<CartItem[]>([]);
  loading = signal(false);
  submitted = signal(false);

  checkoutForm = this.fb.group({
    customerName: ['', [Validators.required, Validators.minLength(2)]],
    customerEmail: ['', [Validators.required, Validators.email]],
    customerPhone: ['', [Validators.required, Validators.pattern(/^[0-9]{10,11}$/)]],
    customerAddress: ['', [Validators.required, Validators.minLength(10)]],
    paymentMethod: ['momo', [Validators.required]]
  });

  cartTotal = computed(() => {
    return this.cart().reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  });

  ngOnInit() {
    this.loadCart();
  }

  loadCart() {
    const stored = localStorage.getItem('cart');
    if (stored) {
      const cartData = JSON.parse(stored);
      this.cart.set(cartData);
    }

    if (this.cart().length === 0) {
      this.router.navigate(['/']);
    }
  }

  getImageUrl(fileName: string | null | undefined): string | null {
    return this.productService.getImageUrl(fileName);
  }

  async onSubmit() {
    if (this.checkoutForm.invalid || this.cart().length === 0) {
      return;
    }

    this.loading.set(true);
    this.submitted.set(true);

    try {
      const formValue = this.checkoutForm.value;

      const orderRequest: CreateOrderRequest = {
        customerName: formValue.customerName!,
        customerEmail: formValue.customerEmail!,
        customerPhone: formValue.customerPhone!,
        customerAddress: formValue.customerAddress!,
        paymentMethod: formValue.paymentMethod as 'momo' | 'cod',
        items: this.cart().map(item => ({
          productId: item.product.id!,
          quantity: item.quantity
        }))
      };

      this.orderService.createOrder(orderRequest).subscribe({
        next: (response) => {
          this.loading.set(false);

          if (response.success) {
            // Clear cart
            localStorage.removeItem('cart');
            this.cart.set([]);

            if (response.data.payUrl) {
              // Redirect to MoMo payment
              window.location.href = response.data.payUrl;
            } else {
              // COD payment - navigate to success page
              this.router.navigate(['/order-success'], {
                queryParams: { orderId: response.data.order.id }
              });
            }
          }
        },
        error: (error) => {
          this.loading.set(false);
          console.error('Order creation failed:', error);
          alert('Failed to create order. Please try again.');
        }
      });
    } catch (error) {
      this.loading.set(false);
      console.error('Error during checkout:', error);
      alert('An error occurred. Please try again.');
    }
  }

  goBack() {
    this.router.navigate(['/']);
  }
}
