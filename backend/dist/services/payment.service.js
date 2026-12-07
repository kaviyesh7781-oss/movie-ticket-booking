"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentService = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const razorpay_1 = __importDefault(require("razorpay"));
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
const generateBookingId_1 = require("../utils/generateBookingId");
const mappers_1 = require("../utils/mappers");
const seatMaintenance_1 = require("../utils/seatMaintenance");
const booking_service_1 = require("./booking.service");
const razorpay = env_1.env.razorpayEnabled
    ? new razorpay_1.default({ key_id: env_1.env.RAZORPAY_KEY_ID, key_secret: env_1.env.RAZORPAY_KEY_SECRET })
    : null;
function verifyRazorpaySignature(orderId, paymentId, signature) {
    const expected = node_crypto_1.default
        .createHmac('sha256', env_1.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && node_crypto_1.default.timingSafeEqual(a, b);
}
function verifyWebhookSignature(rawBody, signature) {
    if (!env_1.env.RAZORPAY_WEBHOOK_SECRET)
        return false;
    const expected = node_crypto_1.default
        .createHmac('sha256', env_1.env.RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && node_crypto_1.default.timingSafeEqual(a, b);
}
async function ensureSeatsStillHeld(bookingId, numberOfSeats, showId) {
    const seats = await database_1.prisma.showSeat.findMany({
        where: { bookingId, showId },
        select: { status: true },
    });
    return seats.length === numberOfSeats && seats.every((seat) => seat.status === 'LOCKED');
}
exports.paymentService = {
    async createOrder(userId, bookingId) {
        await (0, seatMaintenance_1.expireStaleBookings)();
        const booking = await database_1.prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
                show: { include: { movie: true, theatre: true } },
                payments: { orderBy: { createdAt: 'desc' } },
            },
        });
        if (!booking)
            throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
        if (booking.userId !== userId) {
            throw apiResponse_1.ApiError.forbidden('You do not have access to this booking.', 'BOOKING_FORBIDDEN');
        }
        if (booking.bookingStatus !== 'PENDING' || booking.paymentStatus !== 'PENDING') {
            throw apiResponse_1.ApiError.conflict('This booking is not awaiting payment.', 'BOOKING_NOT_PAYABLE');
        }
        if (Date.now() - booking.createdAt.getTime() > env_1.env.paymentWindowMs) {
            throw apiResponse_1.ApiError.conflict('The payment window for this booking has expired. Please book again.', 'PAYMENT_WINDOW_EXPIRED');
        }
        if (!(await ensureSeatsStillHeld(bookingId, booking.numberOfSeats, booking.showId))) {
            throw apiResponse_1.ApiError.conflict('Your seats are no longer held. Please select seats again.', 'SEAT_HOLD_INVALID');
        }
        // Reuse an open order for the same booking (safe idempotency).
        const reusable = booking.payments.find((payment) => payment.status === 'CREATED' || payment.status === 'PENDING');
        if (reusable) {
            return {
                payment: (0, mappers_1.paymentDto)(reusable),
                order: {
                    id: reusable.gatewayOrderId,
                    amount: reusable.amount,
                    amountInRupees: reusable.amount / 100,
                    currency: env_1.env.PAYMENT_CURRENCY,
                    provider: reusable.paymentGateway === 'RAZORPAY' ? 'razorpay' : 'mock',
                    keyId: reusable.paymentGateway === 'RAZORPAY' ? env_1.env.RAZORPAY_KEY_ID : null,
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
        let gateway = 'MOCK';
        let gatewayOrderId = (0, generateBookingId_1.generateMockOrderId)();
        if (env_1.env.razorpayEnabled && razorpay) {
            gateway = 'RAZORPAY';
            const order = await razorpay.orders.create({
                amount: booking.totalAmount,
                currency: env_1.env.PAYMENT_CURRENCY,
                receipt: booking.bookingReference,
                notes: {
                    bookingId: String(booking.id),
                    bookingReference: booking.bookingReference,
                    userId: String(userId),
                },
            });
            gatewayOrderId = String(order.id);
        }
        const payment = await database_1.prisma.payment.create({
            data: {
                bookingId,
                paymentGateway: gateway,
                gatewayOrderId,
                amount: booking.totalAmount,
                status: 'CREATED',
            },
        });
        return {
            payment: (0, mappers_1.paymentDto)(payment),
            order: {
                id: gatewayOrderId,
                amount: booking.totalAmount,
                amountInRupees: booking.totalAmount / 100,
                currency: env_1.env.PAYMENT_CURRENCY,
                provider: gateway === 'RAZORPAY' ? 'razorpay' : 'mock',
                keyId: gateway === 'RAZORPAY' ? env_1.env.RAZORPAY_KEY_ID : null,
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
    async verify(userId, input) {
        const payment = await database_1.prisma.payment.findUnique({
            where: { gatewayOrderId: input.gatewayOrderId },
            include: { booking: true },
        });
        if (!payment || payment.bookingId !== input.bookingId) {
            throw apiResponse_1.ApiError.notFound('Payment order not found for this booking.', 'PAYMENT_ORDER_NOT_FOUND');
        }
        if (payment.booking.userId !== userId) {
            throw apiResponse_1.ApiError.forbidden('You do not have access to this payment.', 'PAYMENT_FORBIDDEN');
        }
        if (payment.amount !== payment.booking.totalAmount) {
            throw apiResponse_1.ApiError.badRequest('Payment amount does not match the booking total.', 'AMOUNT_MISMATCH');
        }
        if (payment.status === 'PAID' || payment.booking.paymentStatus === 'PAID') {
            const full = await database_1.prisma.booking.findUnique({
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
                booking: full ? (0, mappers_1.bookingDto)(full) : null,
                payment: (0, mappers_1.paymentDto)(payment),
            };
        }
        let gatewayPaymentId = input.gatewayPaymentId ?? null;
        let method = input.paymentMethod ?? 'unknown';
        if (payment.paymentGateway === 'RAZORPAY') {
            if (!input.gatewayPaymentId || !input.signature) {
                throw apiResponse_1.ApiError.badRequest('Razorpay payment id and signature are required.', 'PAYMENT_SIGNATURE_REQUIRED');
            }
            if (!verifyRazorpaySignature(payment.gatewayOrderId, input.gatewayPaymentId, input.signature)) {
                await database_1.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
                throw apiResponse_1.ApiError.badRequest('Payment signature verification failed.', 'PAYMENT_SIGNATURE_INVALID');
            }
            if (!razorpay) {
                throw apiResponse_1.ApiError.badRequest('Razorpay is not configured.', 'PAYMENT_GATEWAY_UNAVAILABLE');
            }
            const remote = (await razorpay.payments.fetch(input.gatewayPaymentId));
            if (remote.order_id !== payment.gatewayOrderId ||
                Number(remote.amount) !== payment.amount ||
                remote.status !== 'captured') {
                await database_1.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
                throw apiResponse_1.ApiError.badRequest('The payment could not be verified with Razorpay.', 'PAYMENT_NOT_CAPTURED');
            }
            gatewayPaymentId = input.gatewayPaymentId;
            method = remote.method ?? input.paymentMethod ?? 'unknown';
        }
        else {
            // Mock provider for local development. It still validates the server-side
            // order and amount — the frontend cannot merely "report success".
            gatewayPaymentId = gatewayPaymentId ?? (0, generateBookingId_1.generateMockPaymentId)();
            method = input.paymentMethod ?? 'mock';
        }
        const confirmed = await (0, booking_service_1.confirmBookingPayment)(payment.bookingId, payment.id, gatewayPaymentId, method);
        const updatedPayment = await database_1.prisma.payment.findUnique({ where: { id: payment.id } });
        return {
            verified: true,
            alreadyConfirmed: false,
            booking: (0, mappers_1.bookingDto)(confirmed),
            payment: (0, mappers_1.paymentDto)(updatedPayment ?? payment),
        };
    },
    async status(paymentId, userId, isAdmin = false) {
        const payment = await database_1.prisma.payment.findUnique({
            where: { id: paymentId },
            include: { booking: true },
        });
        if (!payment)
            throw apiResponse_1.ApiError.notFound('Payment not found.', 'PAYMENT_NOT_FOUND');
        if (!isAdmin && payment.booking.userId !== userId) {
            throw apiResponse_1.ApiError.forbidden('You do not have access to this payment.', 'PAYMENT_FORBIDDEN');
        }
        return {
            payment: (0, mappers_1.paymentDto)(payment),
            booking: {
                id: payment.booking.id,
                bookingReference: payment.booking.bookingReference,
                bookingStatus: payment.booking.bookingStatus,
                paymentStatus: payment.booking.paymentStatus,
            },
        };
    },
    async webhook(rawBody, signature, payload) {
        if (!signature) {
            throw apiResponse_1.ApiError.badRequest('Missing webhook signature.', 'WEBHOOK_SIGNATURE_MISSING');
        }
        if (!verifyWebhookSignature(rawBody, signature)) {
            throw apiResponse_1.ApiError.badRequest('Invalid webhook signature.', 'WEBHOOK_SIGNATURE_INVALID');
        }
        const body = payload;
        const entity = body.payload?.payment?.entity;
        if (!body.event || !entity?.order_id) {
            return { received: true, ignored: true };
        }
        const payment = await database_1.prisma.payment.findUnique({
            where: { gatewayOrderId: entity.order_id },
            include: { booking: true },
        });
        if (!payment)
            return { received: true, ignored: true, reason: 'unknown_order' };
        if (body.event === 'payment.failed') {
            if (payment.status !== 'PAID') {
                await database_1.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
            }
            return { received: true };
        }
        if (body.event === 'payment.captured' || body.event === 'order.paid') {
            if (Number(entity.amount) !== payment.amount) {
                throw apiResponse_1.ApiError.badRequest('Webhook amount does not match the order.', 'WEBHOOK_AMOUNT_MISMATCH');
            }
            if (payment.status === 'PAID')
                return { received: true, alreadyConfirmed: true };
            await (0, booking_service_1.confirmBookingPayment)(payment.bookingId, payment.id, entity.id ?? null, entity.method ?? 'unknown');
            return { received: true, confirmed: true };
        }
        return { received: true, ignored: true };
    },
};
//# sourceMappingURL=payment.service.js.map