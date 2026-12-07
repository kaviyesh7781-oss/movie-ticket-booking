import { paymentService } from '../services/payment.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const paymentController = {
  createOrder: asyncHandler(async (req, res) => {
    const result = await paymentService.createOrder(req.user!.id, req.body.bookingId);
    return sendSuccess(res, result, 'Payment order created', 201);
  }),

  verify: asyncHandler(async (req, res) => {
    const result = await paymentService.verify(req.user!.id, req.body);
    return sendSuccess(
      res,
      result,
      result.alreadyConfirmed ? 'Payment already verified' : 'Payment verified and booking confirmed',
    );
  }),

  status: asyncHandler(async (req, res) => {
    const result = await paymentService.status(
      Number(req.params.id),
      req.user!.id,
      req.user!.role === 'ADMIN',
    );
    return sendSuccess(res, result, 'Payment status retrieved successfully');
  }),

  webhook: asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
    let parsed: unknown = {};
    try {
      parsed = JSON.parse(rawBody.toString('utf8'));
    } catch {
      parsed = {};
    }
    const result = await paymentService.webhook(rawBody, signature, parsed);
    return res.status(200).json({ success: true, ...result });
  }),
};
