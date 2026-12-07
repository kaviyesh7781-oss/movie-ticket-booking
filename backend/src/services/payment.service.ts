import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { ApiError } from '../utils/apiResponse';
import {
  generateMockOrderId,
  generateMockPaymentId,
} from '../utils/generateBookingId';
import { bookingDto, paymentDto } from '../utils/mappers';
import { expireStaleBookings } from '../utils/seatMaintenance';
import { confirmBookingPayment } from './booking.service';

const razorpay = env.razorpayEnabled
  ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
  : null;

function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function ensureSeatsStillHeld(bookingId: number, numberOfSeats: number, showId: number) {
  const seats = await prisma.showSeat.findMany({
    where: { bookingId, showId },
    select: { status: true },
  });
  return seats.length === numberOfSeats && seats.every((seat) => seat.status === 'LOCKED');
}

export const paymentService = {
  async createOrder(userId: number, bookingId: number) {
    await expireStaleBookings();

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        show: { include: { movie: true, theatre: true } },
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!booking) throw ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
    if (booking.userId !== userId) {
      throw ApiError.forbidden('You do not have access to this booking.', 'BOOKING_FORBIDDEN');
    }
    if (booking.bookingStatus !== 'PENDING' || booking.paymentStatus !== 'PENDING') {
      throw ApiError.conflict('This booking is not awaiting payment.', 'BOOKING_NOT_PAYABLE');
    }
    if (Date.now() - booking.createdAt.getTime() > env.paymentWindowMs) {
      throw ApiError.conflict(
        'The payment window for this booking has expired. Please book again.',
        'PAYMENT_WINDOW_EXPIRED',
      );
    }
    if (!(await ensureSeatsStillHeld(bookingId, booking.numberOfSeats, booking.showId))) {
      throw ApiError.conflict(
        'Your seats are no longer held. Please select seats again.',
        'SEAT_HOLD_INVALID',
      );
    }

    // Reuse an open order for the same booking (safe idempotency).
    const reusable = booking.payments.find(
      (payment) => payment.status === 'CREATED' || payment.status === 'PENDING',
    );

    if (reusable) {
      return {
        payment: paymentDto(reusable),
        order: {
          id: reusable.gatewayOrderId,
          amount: reusable.amount,
          amountInRupees: reusable.amount / 100,
          currency: env.PAYMENT_CURRENCY,
          provider: reusable.paymentGateway === 'RAZORPAY' ? 'razorpay' : 'mock',
          keyId: reusable.paymentGateway === 'RAZORPAY' ? env.RAZORPAY_KEY_ID : null,
        },
        booking: {
          id: booking.id,
          bookingReference: booking.bookingReference,
          total: booking.totalAmount / 100,
          paymentStatus: booking.paymentStatus,
        },
        bookingReference: booking.bookingReference,
      };
    }

    let gateway: 'RAZORPAY' | 'MOCK' = 'MOCK';
    let gatewayOrderId = generateMockOrderId();

    if (env.razorpayEnabled && razorpay) {
      gateway = 'RAZORPAY';
      const order = await razorpay.orders.create({
        amount: booking.totalAmount,
        currency: env.PAYMENT_CURRENCY,
        receipt: booking.bookingReference,
        notes: {
          bookingId: String(booking.id),
          bookingReference: booking.bookingReference,
          userId: String(userId),
        },
      });
      gatewayOrderId = String((order as { id: string }).id);
    }

    const payment = await prisma.payment.create({
      data: {
        bookingId,
        paymentGateway: gateway,
        gatewayOrderId,
        amount: booking.totalAmount,
        status: 'CREATED',
      },
    });

    return {
      payment: paymentDto(payment),
      order: {
        id: gatewayOrderId,
        amount: booking.totalAmount,
        amountInRupees: booking.totalAmount / 100,
        currency: env.PAYMENT_CURRENCY,
        provider: gateway === 'RAZORPAY' ? 'razorpay' : 'mock',
        keyId: gateway === 'RAZORPAY' ? env.RAZORPAY_KEY_ID : null,
      },
      booking: {
        id: booking.id,
        bookingReference: booking.bookingReference,
        total: booking.totalAmount / 100,
        paymentStatus: booking.paymentStatus,
      },
      bookingReference: booking.bookingReference,
    };
  },

  async verify(
    userId: number,
    input: {
      bookingId: number;
      gatewayOrderId: string;
      gatewayPaymentId?: string;
      signature?: string;
      paymentMethod?: string;
    },
  ) {
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId: input.gatewayOrderId },
      include: { booking: true },
    });

    if (!payment || payment.bookingId !== input.bookingId) {
      throw ApiError.notFound('Payment order not found for this booking.', 'PAYMENT_ORDER_NOT_FOUND');
    }
    if (payment.booking.userId !== userId) {
      throw ApiError.forbidden('You do not have access to this payment.', 'PAYMENT_FORBIDDEN');
    }
    if (payment.amount !== payment.booking.totalAmount) {
      throw ApiError.badRequest('Payment amount does not match the booking total.', 'AMOUNT_MISMATCH');
    }
    if (payment.status === 'PAID' || payment.booking.paymentStatus === 'PAID') {
      const full = await prisma.booking.findUnique({
        where: { id: payment.bookingId },
        include: {
          seats: { include: { seat: true } },
          show: {
            include: { movie: true, screen: true, theatre: { include: { city: true } } },
          },
          payments: { orderBy: { createdAt: 'desc' } },
        },
      });
      return {
        verified: true,
        alreadyConfirmed: true,
        booking: full ? bookingDto(full) : null,
        payment: paymentDto(payment),
      };
    }

    let gatewayPaymentId = input.gatewayPaymentId ?? null;
    let method = input.paymentMethod ?? 'unknown';

    if (payment.paymentGateway === 'RAZORPAY') {
      if (!input.gatewayPaymentId || !input.signature) {
        throw ApiError.badRequest(
          'Razorpay payment id and signature are required.',
          'PAYMENT_SIGNATURE_REQUIRED',
        );
      }
      if (!verifyRazorpaySignature(payment.gatewayOrderId, input.gatewayPaymentId, input.signature)) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
        throw ApiError.badRequest('Payment signature verification failed.', 'PAYMENT_SIGNATURE_INVALID');
      }

      if (!razorpay) {
        throw ApiError.badRequest('Razorpay is not configured.', 'PAYMENT_GATEWAY_UNAVAILABLE');
      }

      const remote = (await razorpay.payments.fetch(input.gatewayPaymentId)) as unknown as {
        order_id?: string;
        amount?: number;
        status?: string;
        method?: string;
      };

      if (
        remote.order_id !== payment.gatewayOrderId ||
        Number(remote.amount) !== payment.amount ||
        remote.status !== 'captured'
      ) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
        throw ApiError.badRequest(
          'The payment could not be verified with Razorpay.',
          'PAYMENT_NOT_CAPTURED',
        );
      }
      gatewayPaymentId = input.gatewayPaymentId;
      method = remote.method ?? input.paymentMethod ?? 'unknown';
    } else {
      // Mock provider for local development. It still validates the server-side
      // order and amount — the frontend cannot merely "report success".
      gatewayPaymentId = gatewayPaymentId ?? generateMockPaymentId();
      method = input.paymentMethod ?? 'mock';
    }

    const confirmed = await confirmBookingPayment(
      payment.bookingId,
      payment.id,
      gatewayPaymentId,
      method,
    );
    const updatedPayment = await prisma.payment.findUnique({ where: { id: payment.id } });

    return {
      verified: true,
      alreadyConfirmed: false,
      booking: bookingDto(confirmed),
      payment: paymentDto(updatedPayment ?? payment),
    };
  },

  async status(paymentId: number, userId: number, isAdmin = false) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: true },
    });
    if (!payment) throw ApiError.notFound('Payment not found.', 'PAYMENT_NOT_FOUND');
    if (!isAdmin && payment.booking.userId !== userId) {
      throw ApiError.forbidden('You do not have access to this payment.', 'PAYMENT_FORBIDDEN');
    }
    return {
      payment: paymentDto(payment),
      booking: {
        id: payment.booking.id,
        bookingReference: payment.booking.bookingReference,
        bookingStatus: payment.booking.bookingStatus,
        paymentStatus: payment.booking.paymentStatus,
      },
    };
  },

  async webhook(rawBody: Buffer, signature: string | undefined, payload: unknown) {
    if (!signature) {
      throw ApiError.badRequest('Missing webhook signature.', 'WEBHOOK_SIGNATURE_MISSING');
    }
    if (!verifyWebhookSignature(rawBody, signature)) {
      throw ApiError.badRequest('Invalid webhook signature.', 'WEBHOOK_SIGNATURE_INVALID');
    }

    const body = payload as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            status?: string;
            method?: string;
          };
        };
      };
    };

    const entity = body.payload?.payment?.entity;
    if (!body.event || !entity?.order_id) {
      return { received: true, ignored: true };
    }

    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId: entity.order_id },
      include: { booking: true },
    });
    if (!payment) return { received: true, ignored: true, reason: 'unknown_order' };

    if (body.event === 'payment.failed') {
      if (payment.status !== 'PAID') {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      }
      return { received: true };
    }

    if (body.event === 'payment.captured' || body.event === 'order.paid') {
      if (Number(entity.amount) !== payment.amount) {
        throw ApiError.badRequest('Webhook amount does not match the order.', 'WEBHOOK_AMOUNT_MISMATCH');
      }
      if (payment.status === 'PAID') return { received: true, alreadyConfirmed: true };

      await confirmBookingPayment(
        payment.bookingId,
        payment.id,
        entity.id ?? null,
        entity.method ?? 'unknown',
      );
      return { received: true, confirmed: true };
    }

    return { received: true, ignored: true };
  },
};
