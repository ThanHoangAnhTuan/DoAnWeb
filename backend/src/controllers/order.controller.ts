import { Request, Response } from 'express';
import * as orderService from '../services/order.service';
import { verifyMomoSignature } from '../services/momo.service';
import { getPagination } from '../utils/pagination';
import { jsonResponse } from '../utils/response';

/**
 * Create a new order
 */
export const createOrder = async (req: Request, res: Response) => {
  try {
    const result = await orderService.createOrder(req.body);

    jsonResponse(res, 20100, {
      order: result.order,
      payUrl: result.payUrl
    });
  } catch (error: any) {
    console.error('Create order error:', error);

    if (error.message.includes('not found')) {
      return jsonResponse(res, 40400, null);
    }

    if (error.message.includes('Insufficient stock')) {
      return jsonResponse(res, 40000, null);
    }

    jsonResponse(res, 50000, null);
  }
};

/**
 * Get order by ID
 */
export const getOrderById = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const order = await orderService.getOrderById(id);

    if (!order) {
      return jsonResponse(res, 40400, null);
    }

    jsonResponse(res, 20000, order);
  } catch (error) {
    console.error('Get order error:', error);
    jsonResponse(res, 50000, null);
  }
};

/**
 * Get all orders with pagination
 */
export const getOrders = async (req: Request, res: Response) => {
  const { page, limit } = getPagination(req);

  try {
    const result = await orderService.getOrders(page, limit);
    jsonResponse(res, 20000, result.data, result.pagination);
  } catch (error) {
    console.error('Get orders error:', error);
    jsonResponse(res, 50000, null);
  }
};

/**
 * Update order status
 */
export const updateOrderStatus = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { orderStatus } = req.body;

  try {
    const order = await orderService.updateOrderStatus(id, orderStatus);

    if (!order) {
      return jsonResponse(res, 40400, null);
    }

    jsonResponse(res, 20000, order);
  } catch (error) {
    console.error('Update order status error:', error);
    jsonResponse(res, 50000, null);
  }
};

/**
 * Cancel order
 */
export const cancelOrder = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const order = await orderService.cancelOrder(id);

    if (!order) {
      return jsonResponse(res, 40400, null);
    }

    jsonResponse(res, 20000, order);
  } catch (error) {
    console.error('Cancel order error:', error);
    jsonResponse(res, 50000, null);
  }
};

/**
 * MoMo payment callback (IPN)
 * This endpoint is called by MoMo after payment
 */
export const momoCallback = async (req: Request, res: Response) => {
  console.log('MoMo Callback received:', req.body);

  try {
    // Verify signature
    const isValidSignature = verifyMomoSignature(req.body);

    if (!isValidSignature) {
      console.error('Invalid MoMo signature');
      return res.status(400).json({
        message: 'Invalid signature'
      });
    }

    const { orderId, resultCode, transId } = req.body;

    // Update payment status based on result code
    let paymentStatus = 'pending';
    if (resultCode === 0) {
      paymentStatus = 'paid';
    } else if (resultCode === 1006) {
      paymentStatus = 'cancelled';
    } else {
      paymentStatus = 'failed';
    }

    // Update order payment status
    await orderService.updateOrderPaymentStatus(orderId, paymentStatus, transId);

    // Respond to MoMo
    res.status(200).json({
      message: 'Success'
    });
  } catch (error) {
    console.error('MoMo callback error:', error);
    res.status(500).json({
      message: 'Internal server error'
    });
  }
};

/**
 * Check payment status
 * This endpoint is called by frontend to check payment status
 */
export const checkPaymentStatus = async (req: Request, res: Response) => {
  const { orderId } = req.params;

  try {
    const order = await orderService.getOrderById(orderId);

    if (!order) {
      return jsonResponse(res, 40400, null);
    }

    jsonResponse(res, 20000, {
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus
    });
  } catch (error) {
    console.error('Check payment status error:', error);
    jsonResponse(res, 50000, null);
  }
};
