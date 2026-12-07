import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Human-friendly, unguessable booking reference: NR-XXXXXX. */
export function generateBookingId(): string {
  const bytes = crypto.randomBytes(6);
  const code = Array.from(bytes)
    .map((byte) => ALPHABET[byte % ALPHABET.length])
    .join('');
  return `NR-${code}`;
}

export function generateMockOrderId(): string {
  return `mock_order_${crypto.randomBytes(10).toString('hex')}`;
}

export function generateMockPaymentId(): string {
  return `mock_pay_${crypto.randomBytes(10).toString('hex')}`;
}

/** HMAC reference embedded in the ticket QR. Contains no personal data. */
export function signBookingReference(secret: string, bookingReference: string): string {
  const signature = crypto
    .createHmac('sha256', secret)
    .update(bookingReference)
    .digest('base64url')
    .slice(0, 24);
  return `${bookingReference}.${signature}`;
}

export function verifyBookingReferenceToken(secret: string, token: string): string | null {
  const [reference, signature] = token.split('.');
  if (!reference || !signature) return null;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(reference)
    .digest('base64url')
    .slice(0, 24);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return reference;
}
