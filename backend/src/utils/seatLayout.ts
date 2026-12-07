import type { SeatCategory } from '@prisma/client';

export const SEATS_PER_ROW = 12;
export const ROW_LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface SeatLayoutRow {
  rowLabel: string;
  seatNumber: number;
  category: SeatCategory;
  seatType: string;
}

export function categoryForRow(rowIndex: number): SeatCategory {
  if (rowIndex < 2) return 'PLATINUM';
  if (rowIndex < 4) return 'GOLD';
  return 'SILVER';
}

/** Build the default A–H × 12-seat layout (96 seats) for a screen. */
export function buildSeatLayout(totalSeats = SEATS_PER_ROW * 8): SeatLayoutRow[] {
  const seats: SeatLayoutRow[] = [];
  const rowCount = Math.ceil(totalSeats / SEATS_PER_ROW);

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const rowLabel = ROW_LABELS[rowIndex] ?? `R${rowIndex + 1}`;
    const seatsInRow = Math.min(SEATS_PER_ROW, totalSeats - rowIndex * SEATS_PER_ROW);
    for (let seatNumber = 1; seatNumber <= seatsInRow; seatNumber += 1) {
      seats.push({
        rowLabel,
        seatNumber,
        category: categoryForRow(rowIndex),
        seatType: 'STANDARD',
      });
    }
  }
  return seats;
}
