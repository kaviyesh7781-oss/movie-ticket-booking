import { env } from '../config/env';

export interface PriceBreakdown {
  ticketAmount: number;
  convenienceFee: number;
  gstAmount: number;
  totalAmount: number;
  perSeatFee: number;
  gstPercent: number;
}

export interface PricedSeat {
  seatPrice: number;
}

/**
 * All monetary calculations happen here, in integer paise.
 * Frontend-provided prices are never used.
 */
export function calculatePrice(
  seats: PricedSeat[],
  options?: { convenienceFeePerSeat?: number; gstPercent?: number },
): PriceBreakdown {
  const feePerSeat = options?.convenienceFeePerSeat ?? env.CONVENIENCE_FEE_PER_SEAT_PAISE;
  const gstPercent = options?.gstPercent ?? env.GST_PERCENT;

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

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

/** Utility used by both show and booking API mappers. */
export function priceForCategory(
  show: { silverPrice: number; goldPrice: number; platinumPrice: number },
  category: 'SILVER' | 'GOLD' | 'PLATINUM',
): number {
  if (category === 'PLATINUM') return show.platinumPrice;
  if (category === 'GOLD') return show.goldPrice;
  return show.silverPrice;
}
