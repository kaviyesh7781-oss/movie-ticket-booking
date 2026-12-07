"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateBookingId = generateBookingId;
exports.generateMockOrderId = generateMockOrderId;
exports.generateMockPaymentId = generateMockPaymentId;
exports.signBookingReference = signBookingReference;
exports.verifyBookingReferenceToken = verifyBookingReferenceToken;
const node_crypto_1 = __importDefault(require("node:crypto"));
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Human-friendly, unguessable booking reference: NR-XXXXXX. */
function generateBookingId() {
    const bytes = node_crypto_1.default.randomBytes(6);
    const code = Array.from(bytes)
        .map((byte) => ALPHABET[byte % ALPHABET.length])
        .join('');
    return `NR-${code}`;
}
function generateMockOrderId() {
    return `mock_order_${node_crypto_1.default.randomBytes(10).toString('hex')}`;
}
function generateMockPaymentId() {
    return `mock_pay_${node_crypto_1.default.randomBytes(10).toString('hex')}`;
}
/** HMAC reference embedded in the ticket QR. Contains no personal data. */
function signBookingReference(secret, bookingReference) {
    const signature = node_crypto_1.default
        .createHmac('sha256', secret)
        .update(bookingReference)
        .digest('base64url')
        .slice(0, 24);
    return `${bookingReference}.${signature}`;
}
function verifyBookingReferenceToken(secret, token) {
    const [reference, signature] = token.split('.');
    if (!reference || !signature)
        return null;
    const expected = node_crypto_1.default
        .createHmac('sha256', secret)
        .update(reference)
        .digest('base64url')
        .slice(0, 24);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !node_crypto_1.default.timingSafeEqual(a, b))
        return null;
    return reference;
}
//# sourceMappingURL=generateBookingId.js.map