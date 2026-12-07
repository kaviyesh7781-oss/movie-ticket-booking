"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculatePrice = calculatePrice;
exports.paiseToRupees = paiseToRupees;
exports.priceForCategory = priceForCategory;
const env_1 = require("../config/env");
/**
 * All monetary calculations happen here, in integer paise.
 * Frontend-provided prices are never used.
 */
function calculatePrice(seats, options) {
    const feePerSeat = options?.convenienceFeePerSeat ?? env_1.env.CONVENIENCE_FEE_PER_SEAT_PAISE;
    const gstPercent = options?.gstPercent ?? env_1.env.GST_PERCENT;
    const ticketAmount = seats.reduce((total, seat) => total + Math.round(seat.seatPrice), 0);
    const convenienceFee = feePerSeat * seats.length;
    const gstAmount = Math.round((convenienceFee * gstPercent) / 100);
    const totalAmount = ticketAmount + convenienceFee + gstAmount;
    return {
        ticketAmount,
        convenienceFee,
        gstAmount,
        totalAmount,
        perSeatFee: feePerSeat,
        gstPercent,
    };
}
function paiseToRupees(paise) {
    return Math.round(paise) / 100;
}
/** Utility used by both show and booking API mappers. */
function priceForCategory(show, category) {
    if (category === 'PLATINUM')
        return show.platinumPrice;
    if (category === 'GOLD')
        return show.goldPrice;
    return show.silverPrice;
}
//# sourceMappingURL=calculatePrice.js.map