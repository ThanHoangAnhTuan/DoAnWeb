
export interface Order {
  id: number;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  totalAmount: number;
  paymentMethod: 'momo' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'cancelled';
  orderStatus: 'pending' | 'processing' | 'shipping' | 'completed' | 'cancelled';
  momoTransactionId?: string;
  momoRequestId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface OrderDetail {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  productPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderWithDetails extends Order {
  items: OrderDetail[];
}

export interface CreateOrderRequest {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: 'momo' | 'cod';
  items: {
    productId: number;
    quantity: number;
  }[];
}

export interface MomoPaymentResponse {
  partnerCode: string;
  orderId: string;
  requestId: string;
  amount: number;
  responseTime: number;
  message: string;
  resultCode: number;
  payUrl?: string;
  deeplink?: string;
  qrCodeUrl?: string;
}
