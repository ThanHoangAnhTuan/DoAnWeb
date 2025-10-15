import crypto from 'crypto';
import https from 'https';
import { MomoPaymentResponse } from '../models/Order';

interface MomoConfig {
  partnerCode: string;
  accessKey: string;
  secretKey: string;
  redirectUrl: string;
  ipnUrl: string;
  requestType: string;
}

// MoMo configuration (use environment variables in production)
const momoConfig: MomoConfig = {
  partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO',
  accessKey: process.env.MOMO_ACCESS_KEY || 'F8BBA842ECF85',
  secretKey: process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi640xX08PD3vg6EkVlz',
  redirectUrl: process.env.MOMO_REDIRECT_URL || 'http://localhost:4200/order-success',
  ipnUrl: process.env.MOMO_IPN_URL || 'http://localhost:3000/api/orders/momo-callback',
  requestType: 'captureWallet'
};

/**
 * Generate HMAC SHA256 signature for MoMo payment
 */
const generateSignature = (rawSignature: string): string => {
  return crypto
    .createHmac('sha256', momoConfig.secretKey)
    .update(rawSignature)
    .digest('hex');
};

/**
 * Create MoMo payment request
 * @param orderId - Order ID
 * @param amount - Payment amount
 * @param orderInfo - Order description
 * @returns Promise with MoMo payment response
 */
export const createMomoPayment = (
  orderId: string,
  amount: number,
  orderInfo: string
): Promise<MomoPaymentResponse> => {
  return new Promise((resolve, reject) => {
    const requestId = `${orderId}_${Date.now()}`;
    const extraData = '';
    const orderGroupId = '';
    const autoCapture = true;
    const lang = 'vi';

    // Generate raw signature
    const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${momoConfig.ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${momoConfig.partnerCode}&redirectUrl=${momoConfig.redirectUrl}&requestId=${requestId}&requestType=${momoConfig.requestType}`;

    // Generate signature
    const signature = generateSignature(rawSignature);

    // Create request body
    const requestBody = JSON.stringify({
      partnerCode: momoConfig.partnerCode,
      partnerName: 'Apple Store Vietnam',
      storeId: 'AppleStore',
      requestId: requestId,
      amount: amount,
      orderId: orderId,
      orderInfo: orderInfo,
      redirectUrl: momoConfig.redirectUrl,
      ipnUrl: momoConfig.ipnUrl,
      lang: lang,
      requestType: momoConfig.requestType,
      autoCapture: autoCapture,
      extraData: extraData,
      orderGroupId: orderGroupId,
      signature: signature
    });

    // Configure HTTPS request
    const options = {
      hostname: 'test-payment.momo.vn',
      port: 443,
      path: '/v2/gateway/api/create',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    // Send request to MoMo
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response: MomoPaymentResponse = JSON.parse(data);
          console.log('MoMo Payment Response:', response);

          if (response.resultCode === 0) {
            resolve(response);
          } else {
            reject(new Error(`MoMo Error: ${response.message}`));
          }
        } catch (error) {
          reject(new Error('Failed to parse MoMo response'));
        }
      });
    });

    req.on('error', (error) => {
      console.error('MoMo Request Error:', error);
      reject(error);
    });

    req.write(requestBody);
    req.end();
  });
};

/**
 * Verify MoMo callback signature
 * @param data - Callback data from MoMo
 * @returns boolean indicating if signature is valid
 */
export const verifyMomoSignature = (data: any): boolean => {
  const {
    partnerCode,
    orderId,
    requestId,
    amount,
    orderInfo,
    orderType,
    transId,
    resultCode,
    message,
    payType,
    responseTime,
    extraData,
    signature
  } = data;

  // Generate raw signature for verification
  const rawSignature = `accessKey=${momoConfig.accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;

  const expectedSignature = generateSignature(rawSignature);

  return signature === expectedSignature;
};
