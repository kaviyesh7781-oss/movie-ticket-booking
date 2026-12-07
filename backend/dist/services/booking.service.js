"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingService = void 0;
exports.confirmBookingPayment = confirmBookingPayment;
const qrcode_1 = __importDefault(require("qrcode"));
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
const calculatePrice_1 = require("../utils/calculatePrice");
const dates_1 = require("../utils/dates");
const generateBookingId_1 = require("../utils/generateBookingId");
const mappers_1 = require("../utils/mappers");
const seatMaintenance_1 = require("../utils/seatMaintenance");
const BOOKING_INCLUDE = {
    seats: { include: { seat: true } },
    show: {
        include: {
            movie: true,
            screen: true,
            theatre: { include: { city: true } },
        },
    },
    payments: { orderBy: { createdAt: 'desc' } },
};
async function loadBooking(where) {
    return database_1.prisma.booking.findUnique({ where, include: BOOKING_INCLUDE });
}
function assertOwnership(booking, userId, isAdmin, errorCode = 'BOOKING_FORBIDDEN') {
    if (!isAdmin && booking.userId !== userId) {
        throw apiResponse_1.ApiError.forbidden('You do not have access to this booking.', errorCode);
    }
}
exports.bookingService = {
    async create(userId, showId, seatIds) {
        await (0, seatMaintenance_1.expireStaleBookings)();
        const booking = await database_1.prisma.$transaction(async (tx) => {
            await tx.$queryRaw `SELECT id FROM "Show" WHERE id = ${showId} FOR UPDATE`;
            const show = await tx.show.findUnique({
                where: { id: showId },
                include: {
                    movie: true,
                    screen: true,
                    theatre: { include: { city: true } },
                },
            });
            if (!show)
                throw apiResponse_1.ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
            if (show.status === 'CANCELLED') {
                throw apiResponse_1.ApiError.conflict('This show has been cancelled.', 'SHOW_CANCELLED');
            }
            if ((0, mappers_1.dateOnly)(show.showDate) < (0, dates_1.todayISO)()) {
                throw apiResponse_1.ApiError.conflict('This show has already passed.', 'SHOW_PASSED');
            }
            const showSeats = await tx.showSeat.findMany({
                where: { showId, seatId: { in: seatIds } },
                include: { seat: true },
            });
            if (showSeats.length !== seatIds.length) {
                throw apiResponse_1.ApiError.badRequest('One or more selected seats do not belong to this show.', 'INVALID_SEATS');
            }
            const now = new Date();
            const invalid = showSeats.filter((seat) => seat.status !== 'LOCKED' ||
                seat.lockedBy !== userId ||
                seat.bookingId !== null ||
                !seat.lockedUntil ||
                seat.lockedUntil.getTime() <= now.getTime());
            if (invalid.length > 0) {
                const expired = invalid.some((seat) => seat.lockedUntil && seat.lockedUntil.getTime() <= now.getTime());
                throw apiResponse_1.ApiError.conflict(expired
                    ? 'Your seat hold has expired. Please select your seats again.'
                    : 'Selected seats are not locked by you. Please lock them again.', expired ? 'SEAT_LOCK_EXPIRED' : 'SEATS_NOT_LOCKED', invalid.map((seat) => `${seat.seat.rowLabel}${seat.seat.seatNumber}`));
            }
            const pricedSeats = showSeats.map((showSeat) => ({
                seatId: showSeat.seatId,
                category: showSeat.seat.category,
                seatPrice: (0, calculatePrice_1.priceForCategory)(show, showSeat.seat.category),
            }));
            const breakdown = (0, calculatePrice_1.calculatePrice)(pricedSeats);
            let reference = (0, generateBookingId_1.generateBookingId)();
            for (let attempt = 0; attempt < 5; attempt += 1) {
                const clash = await tx.booking.findUnique({
                    where: { bookingReference: reference },
                    select: { id: true },
                });
                if (!clash)
                    break;
                reference = (0, generateBookingId_1.generateBookingId)();
            }
            const created = await tx.booking.create({
                data: {
                    bookingReference: reference,
                    userId,
                    showId,
                    numberOfSeats: pricedSeats.length,
                    ticketAmount: breakdown.ticketAmount,
                    convenienceFee: breakdown.convenienceFee,
                    gstAmount: breakdown.gstAmount,
                    totalAmount: breakdown.totalAmount,
                    bookingStatus: 'PENDING',
                    paymentStatus: 'PENDING',
                    seats: {
                        create: pricedSeats.map((seat) => ({
                            seatId: seat.seatId,
                            seatPrice: seat.seatPrice,
                            seatCategory: seat.category,
                        })),
                    },
                },
            });
            // Attach seats to the booking and extend the hold to the payment window.
            await tx.showSeat.updateMany({
                where: { showId, seatId: { in: seatIds }, lockedBy: userId, status: 'LOCKED' },
                data: {
                    bookingId: created.id,
                    lockedUntil: new Date(Date.now() + env_1.env.paymentWindowMs),
                },
            });
            const full = await tx.booking.findUnique({
                where: { id: created.id },
                include: BOOKING_INCLUDE,
            });
            return full;
        }, { timeout: 15000, maxWait: 15000 });
        return {
            booking: (0, mappers_1.bookingDto)(booking),
            breakdown: {
                ticketAmount: booking.ticketAmount,
                convenienceFee: booking.convenienceFee,
                gstAmount: booking.gstAmount,
                totalAmount: booking.totalAmount,
                currency: 'INR',
            },
        };
    },
    async listForUser(userId, page = 1, limit = 10) {
        await (0, seatMaintenance_1.expireStaleBookings)();
        const where = { userId };
        const [bookings, total] = await database_1.prisma.$transaction([
            database_1.prisma.booking.findMany({
                where,
                include: BOOKING_INCLUDE,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            database_1.prisma.booking.count({ where }),
        ]);
        return {
            items: bookings.map(mappers_1.bookingDto),
            pagination: (0, apiResponse_1.paginationMeta)(page, limit, total),
        };
    },
    async getById(bookingId, userId, isAdmin = false) {
        const booking = await loadBooking({ id: bookingId });
        if (!booking)
            throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
        assertOwnership(booking, userId, isAdmin);
        return (0, mappers_1.bookingDto)(booking);
    },
    async cancel(bookingId, userId, isAdmin = false, reason) {
        const existing = await loadBooking({ id: bookingId });
        if (!existing)
            throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
        assertOwnership(existing, userId, isAdmin);
        if (existing.bookingStatus === 'CANCELLED') {
            throw apiResponse_1.ApiError.conflict('This booking is already cancelled.', 'BOOKING_ALREADY_CANCELLED');
        }
        if (existing.bookingStatus === 'FAILED') {
            throw apiResponse_1.ApiError.conflict('This booking can no longer be cancelled.', 'BOOKING_FAILED');
        }
        if (existing.bookingStatus === 'CONFIRMED' && !isAdmin) {
            const startsAt = (0, dates_1.showStartInstant)(existing.show.showDate, existing.show.startTime);
            if ((0, dates_1.hoursUntil)(startsAt) < 2) {
                throw apiResponse_1.ApiError.conflict('Bookings can only be cancelled up to 2 hours before the show.', 'CANCELLATION_WINDOW_CLOSED');
            }
        }
        const result = await database_1.prisma.$transaction(async (tx) => {
            await tx.$queryRaw `SELECT id FROM "Show" WHERE id = ${existing.showId} FOR UPDATE`;
            const current = await tx.booking.findUnique({
                where: { id: bookingId },
                include: BOOKING_INCLUDE,
            });
            if (!current)
                throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
            if (current.bookingStatus === 'CANCELLED') {
                throw apiResponse_1.ApiError.conflict('This booking is already cancelled.', 'BOOKING_ALREADY_CANCELLED');
            }
            const nextPaymentStatus = current.paymentStatus === 'PAID' ? 'REFUNDED' : current.paymentStatus === 'PENDING' ? 'FAILED' : current.paymentStatus;
            const updated = await tx.booking.update({
                where: { id: bookingId },
                data: {
                    bookingStatus: 'CANCELLED',
                    paymentStatus: nextPaymentStatus,
                },
                include: BOOKING_INCLUDE,
            });
            await tx.showSeat.updateMany({
                where: { bookingId },
                data: {
                    status: 'AVAILABLE',
                    lockedBy: null,
                    lockedUntil: null,
                    bookingId: null,
                },
            });
            if (current.paymentStatus === 'PAID') {
                await tx.payment.updateMany({
                    where: { bookingId, status: 'PAID' },
                    data: { status: 'REFUNDED' },
                });
            }
            else {
                await tx.payment.updateMany({
                    where: { bookingId, status: { in: ['CREATED', 'PENDING'] } },
                    data: { status: 'FAILED' },
                });
            }
            return updated;
        }, { timeout: 15000, maxWait: 15000 });
        return {
            booking: (0, mappers_1.bookingDto)(result),
            reason: reason ?? null,
            refund: {
                eligible: existing.paymentStatus === 'PAID',
                amount: existing.paymentStatus === 'PAID' ? existing.totalAmount : 0,
                message: existing.paymentStatus === 'PAID'
                    ? 'A refund will be processed to the original payment method.'
                    : 'No payment was captured for this booking.',
            },
        };
    },
    async getTicket(bookingId, userId, isAdmin = false) {
        const booking = await loadBooking({ id: bookingId });
        if (!booking)
            throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
        assertOwnership(booking, userId, isAdmin);
        if (booking.bookingStatus !== 'CONFIRMED' || booking.paymentStatus !== 'PAID') {
            throw apiResponse_1.ApiError.conflict('A ticket is only available after successful payment.', 'TICKET_NOT_READY');
        }
        const token = (0, generateBookingId_1.signBookingReference)(env_1.env.JWT_SECRET, booking.bookingReference);
        // The QR contains a signed booking reference only — no email, phone or payment data.
        const qrDataUrl = await qrcode_1.default.toDataURL(token, {
            errorCorrectionLevel: 'M',
            margin: 1,
            width: 220,
            color: { dark: '#0a0b0f', light: '#ffffff' },
        });
        return {
            booking: (0, mappers_1.bookingDto)(booking),
            ticket: {
                bookingReference: booking.bookingReference,
                qrPayload: token,
                qrDataUrl,
                generatedAt: new Date().toISOString(),
            },
        };
    },
};
/** Confirm a booking after verified payment. Shared with the payment service. */
async function confirmBookingPayment(bookingId, paymentId, gatewayPaymentId, method) {
    return database_1.prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
            where: { id: bookingId },
            include: { show: true },
        });
        if (!booking)
            throw apiResponse_1.ApiError.notFound('Booking not found.', 'BOOKING_NOT_FOUND');
        if (booking.bookingStatus === 'CONFIRMED' && booking.paymentStatus === 'PAID') {
            const full = await tx.booking.findUnique({ where: { id: bookingId }, include: BOOKING_INCLUDE });
            return full;
        }
        if (booking.bookingStatus !== 'PENDING') {
            throw apiResponse_1.ApiError.conflict('This booking can no longer be confirmed.', 'BOOKING_NOT_PENDING');
        }
        await tx.$queryRaw `SELECT id FROM "Show" WHERE id = ${booking.showId} FOR UPDATE`;
        const seats = await tx.showSeat.findMany({
            where: { bookingId, showId: booking.showId },
            select: { id: true, status: true },
        });
        if (seats.length !== booking.numberOfSeats || seats.some((seat) => seat.status !== 'LOCKED')) {
            throw apiResponse_1.ApiError.conflict('Your seat hold is no longer valid. The booking was not confirmed.', 'SEAT_HOLD_INVALID');
        }
        await tx.payment.update({
            where: { id: paymentId },
            data: {
                status: 'PAID',
                gatewayPaymentId,
                paymentMethod: method ?? 'unknown',
            },
        });
        await tx.showSeat.updateMany({
            where: { bookingId },
            data: {
                status: 'BOOKED',
                lockedBy: null,
                lockedUntil: null,
            },
        });
        await tx.booking.update({
            where: { id: bookingId },
            data: { bookingStatus: 'CONFIRMED', paymentStatus: 'PAID' },
        });
        const full = await tx.booking.findUnique({ where: { id: bookingId }, include: BOOKING_INCLUDE });
        return full;
    }, { timeout: 15000, maxWait: 15000 });
}
//# sourceMappingURL=booking.service.js.map