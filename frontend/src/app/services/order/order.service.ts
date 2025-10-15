import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateOrderRequest, CreateOrderResponse, Order, OrderWithDetails, PaymentStatusResponse } from '../../models/order.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/orders`;

  /**
   * Create a new order
   * @param orderData - Order creation request
   */
  createOrder(orderData: CreateOrderRequest): Observable<{ success: boolean; code: number; data: CreateOrderResponse }> {
    return this.http.post<{ success: boolean; code: number; data: CreateOrderResponse }>(this.apiUrl, orderData);
  }

  /**
   * Get order by ID with details
   * @param id - Order ID
   */
  getOrderById(id: number): Observable<{ success: boolean; code: number; data: OrderWithDetails }> {
    return this.http.get<{ success: boolean; code: number; data: OrderWithDetails }>(`${this.apiUrl}/${id}`);
  }

  /**
   * Get all orders with pagination
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   */
  getOrders(page: number = 1, limit: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<any>(this.apiUrl, { params });
  }

  /**
   * Update order status
   * @param id - Order ID
   * @param orderStatus - New order status
   */
  updateOrderStatus(id: number, orderStatus: string): Observable<{ success: boolean; code: number; data: Order }> {
    return this.http.put<{ success: boolean; code: number; data: Order }>(`${this.apiUrl}/${id}/status`, { orderStatus });
  }

  /**
   * Cancel order
   * @param id - Order ID
   */
  cancelOrder(id: number): Observable<{ success: boolean; code: number; data: Order }> {
    return this.http.post<{ success: boolean; code: number; data: Order }>(`${this.apiUrl}/${id}/cancel`, {});
  }

  /**
   * Check payment status
   * @param orderId - Order ID
   */
  checkPaymentStatus(orderId: number): Observable<{ success: boolean; code: number; data: PaymentStatusResponse }> {
    return this.http.get<{ success: boolean; code: number; data: PaymentStatusResponse }>(`${this.apiUrl}/${orderId}/payment-status`);
  }
}
