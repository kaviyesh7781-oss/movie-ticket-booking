import { Router, raw } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { paymentController } from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createOrderSchema,
  paymentIdParamSchema,
  verifyPaymentSchema,
} from '../validators/booking.validator';

/** Mounted before express.json() so the raw body is available for signature checks. */
export const paymentWebhookRouter = Router();
paymentWebhookRouter.post(
  '/',
  raw({ type: '*/*', limit: '256kb' }),
  paymentController.webhook,
);

export const paymentRouter = Router();

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    success: false,
    message: 'Too many payment requests. Please try again shortly.',
    errorCode: 'PAYMENT_RATE_LIMITED',
  },
});

paymentRouter.use(authenticate);
paymentRouter.post(
  '/create-order',
  paymentLimiter,
  validate({ body: createOrderSchema }),
  paymentController.createOrder,
);
paymentRouter.post(
  '/verify',
  paymentLimiter,
  validate({ body: verifyPaymentSchema }),
  paymentController.verify,
);
paymentRouter.get(
  '/:id/status',
  validate({ params: paymentIdParamSchema }),
  paymentController.status,
);
