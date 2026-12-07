import { describe, expect, it } from 'vitest';
import { calculatePrice, paiseToRupees, priceForCategory } from '../src/utils/calculatePrice';

describe('calculatePrice', () => {
  it('sums seat prices and adds the per-seat fee plus GST in paise', () => {
    const breakdown = calculatePrice(
      [{ seatPrice: 25000 }, { seatPrice: 25000 }],
      { convenienceFeePerSeat: 3000, gstPercent: 18 },
    );

    expect(breakdown.ticketAmount).toBe(50000);
    expect(breakdown.convenienceFee).toBe(6000);
    expect(breakdown.gstAmount).toBe(1080);
    expect(breakdown.totalAmount).toBe(57080);
    expect(breakdown.gstPercent).toBe(18);
    expect(breakdown.perSeatFee).toBe(3000);
  });

  it('rounds GST to the nearest paise', () => {
    const breakdown = calculatePrice([{ seatPrice: 14000 }], {
      convenienceFeePerSeat: 3000,
      gstPercent: 18,
    });
    // 3000 * 18% = 540 exactly
    expect(breakdown.gstAmount).toBe(540);
    expect(breakdown.totalAmount).toBe(17540);
  });

  it('uses environment defaults when options are omitted', () => {
    const breakdown = calculatePrice([{ seatPrice: 12000 }]);
    expect(breakdown.convenienceFee).toBe(3000);
    expect(breakdown.gstAmount).toBe(540);
    expect(breakdown.totalAmount).toBe(15540);
  });

  it('never trusts fractional seat prices from outside', () => {
    const breakdown = calculatePrice([{ seatPrice: 12000.4 }, { seatPrice: 17999.6 }], {
      convenienceFeePerSeat: 0,
      gstPercent: 0,
    });
    expect(breakdown.ticketAmount).toBe(30000);
    expect(breakdown.totalAmount).toBe(30000);
  });
});

describe('price helpers', () => {
  const show = { silverPrice: 12000, goldPrice: 18000, platinumPrice: 25000 };

  it('maps seat categories to the show price in paise', () => {
    expect(priceForCategory(show, 'SILVER')).toBe(12000);
    expect(priceForCategory(show, 'GOLD')).toBe(18000);
    expect(priceForCategory(show, 'PLATINUM')).toBe(25000);
  });

  it('converts paise to rupees for display', () => {
    expect(paiseToRupees(57080)).toBe(570.8);
    expect(paiseToRupees(0)).toBe(0);
  });
});
