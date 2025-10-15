import pool from '../config/db';
import { Order, OrderDetail, OrderWithDetails, CreateOrderRequest } from '../models/Order';
import { createMomoPayment } from './momo.service';

// Transform database order to camelCase
const transformOrder = (dbOrder: any): Order => {
  if (!dbOrder) return dbOrder;

  return {
    id: dbOrder.id,
    userId: dbOrder.user_id,
    customerName: dbOrder.customer_name,
    customerEmail: dbOrder.customer_email,
    customerPhone: dbOrder.customer_phone,
    customerAddress: dbOrder.customer_address,
    totalAmount: parseFloat(dbOrder.total_amount),
    paymentMethod: dbOrder.payment_method,
    paymentStatus: dbOrder.payment_status,
    orderStatus: dbOrder.order_status,
    momoTransactionId: dbOrder.momo_transaction_id,
    momoRequestId: dbOrder.momo_request_id,
    createdAt: dbOrder.created_at,
    updatedAt: dbOrder.updated_at
  };
};

// Transform database order detail to camelCase
const transformOrderDetail = (dbDetail: any): OrderDetail => {
  if (!dbDetail) return dbDetail;

  return {
    id: dbDetail.id,
    orderId: dbDetail.order_id,
    productId: dbDetail.product_id,
    productName: dbDetail.product_name,
    productPrice: parseFloat(dbDetail.product_price),
    quantity: dbDetail.quantity,
    subtotal: parseFloat(dbDetail.subtotal)
  };
};

/**
 * Create a new order with order details
 */
export const createOrder = async (orderData: CreateOrderRequest): Promise<{ order: Order; payUrl?: string }> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Calculate total amount and validate products
    let totalAmount = 0;
    const productDetails: { id: number; name: string; price: number; quantity: number }[] = [];

    for (const item of orderData.items) {
      const productResult = await client.query(
        'SELECT id, name, price, stock FROM products WHERE id = $1',
        [item.productId]
      );

      if (productResult.rows.length === 0) {
        throw new Error(`Product with ID ${item.productId} not found`);
      }

      const product = productResult.rows[0];

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for product: ${product.name}`);
      }

      const subtotal = parseFloat(product.price) * item.quantity;
      totalAmount += subtotal;

      productDetails.push({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        quantity: item.quantity
      });
    }

    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (
        customer_name, customer_email, customer_phone, customer_address,
        total_amount, payment_method, payment_status, order_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        orderData.customerName,
        orderData.customerEmail,
        orderData.customerPhone,
        orderData.customerAddress,
        totalAmount,
        orderData.paymentMethod,
        'pending',
        'pending'
      ]
    );

    const order = transformOrder(orderResult.rows[0]);

    // Create order details and update product stock
    for (const product of productDetails) {
      const subtotal = product.price * product.quantity;

      // Insert order detail
      await client.query(
        `INSERT INTO order_details (
          order_id, product_id, product_name, product_price, quantity, subtotal
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [order.id, product.id, product.name, product.price, product.quantity, subtotal]
      );

      // Update product stock
      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [product.quantity, product.id]
      );
    }

    await client.query('COMMIT');

    // If payment method is MoMo, create payment request
    let payUrl: string | undefined;
    if (orderData.paymentMethod === 'momo') {
      try {
        const momoResponse = await createMomoPayment(
          order.id.toString(),
          totalAmount,
          `Payment for Order #${order.id}`
        );

        // Update order with MoMo request ID
        await pool.query(
          'UPDATE orders SET momo_request_id = $1 WHERE id = $2',
          [momoResponse.requestId, order.id]
        );

        payUrl = momoResponse.payUrl;
      } catch (error) {
        console.error('MoMo payment creation failed:', error);
        throw new Error('Failed to create MoMo payment');
      }
    }

    return { order, payUrl };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Get order by ID with details
 */
export const getOrderById = async (id: string): Promise<OrderWithDetails | null> => {
  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);

  if (orderResult.rows.length === 0) {
    return null;
  }

  const order = transformOrder(orderResult.rows[0]);

  const detailsResult = await pool.query('SELECT * FROM order_details WHERE order_id = $1', [id]);
  const items = detailsResult.rows.map(transformOrderDetail);

  return { ...order, items };
};

/**
 * Get all orders with pagination
 */
export const getOrders = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;

  const [dataResult, countResult] = await Promise.all([
    pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2', [limit, offset]),
    pool.query('SELECT COUNT(*) FROM orders')
  ]);

  const total = parseInt(countResult.rows[0].count);
  const totalPages = Math.ceil(total / limit);

  return {
    data: dataResult.rows.map(transformOrder),
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

/**
 * Update order payment status
 */
export const updateOrderPaymentStatus = async (
  orderId: string,
  paymentStatus: string,
  momoTransactionId?: string
): Promise<Order | null> => {
  const query = momoTransactionId
    ? 'UPDATE orders SET payment_status = $1, momo_transaction_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *'
    : 'UPDATE orders SET payment_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *';

  const params = momoTransactionId ? [paymentStatus, momoTransactionId, orderId] : [paymentStatus, orderId];

  const result = await pool.query(query, params);

  if (result.rows.length === 0) {
    return null;
  }

  // If payment is successful, update order status to processing
  if (paymentStatus === 'paid') {
    await pool.query(
      'UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['processing', orderId]
    );
  }

  return transformOrder(result.rows[0]);
};

/**
 * Update order status
 */
export const updateOrderStatus = async (orderId: string, orderStatus: string): Promise<Order | null> => {
  const result = await pool.query(
    'UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
    [orderStatus, orderId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return transformOrder(result.rows[0]);
};

/**
 * Cancel order and restore product stock
 */
export const cancelOrder = async (orderId: string): Promise<Order | null> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Get order details
    const detailsResult = await client.query('SELECT * FROM order_details WHERE order_id = $1', [orderId]);

    // Restore product stock
    for (const detail of detailsResult.rows) {
      await client.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [
        detail.quantity,
        detail.product_id
      ]);
    }

    // Update order status
    const orderResult = await client.query(
      'UPDATE orders SET order_status = $1, payment_status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      ['cancelled', 'cancelled', orderId]
    );

    await client.query('COMMIT');

    if (orderResult.rows.length === 0) {
      return null;
    }

    return transformOrder(orderResult.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
