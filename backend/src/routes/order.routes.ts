import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { validateCreateOrder, validateOrderId, validateUpdateOrderStatus } from '../middleware/validators/order.validator';

const router = Router();

/**
 * POST /api/orders
 * Create a new order
 */
router.post('/', validateCreateOrder, orderController.createOrder);

/**
 * GET /api/orders
 * Get all orders with pagination
 */
router.get('/', orderController.getOrders);

/**
 * GET /api/orders/:id
 * Get order by ID
 */
router.get('/:id', validateOrderId, orderController.getOrderById);

/**
 * PUT /api/orders/:id/status
 * Update order status
 */
router.put('/:id/status', validateUpdateOrderStatus, orderController.updateOrderStatus);

/**
 * POST /api/orders/:id/cancel
 * Cancel order
 */
router.post('/:id/cancel', validateOrderId, orderController.cancelOrder);

/**
 * POST /api/orders/momo-callback
 * MoMo payment callback endpoint (IPN)
 */
router.post('/momo-callback', orderController.momoCallback);

/**
 * GET /api/orders/:orderId/payment-status
 * Check payment status
 */
router.get('/:orderId/payment-status', orderController.checkPaymentStatus);

export default router;
