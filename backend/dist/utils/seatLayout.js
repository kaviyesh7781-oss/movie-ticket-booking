"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROW_LABELS = exports.SEATS_PER_ROW = void 0;
exports.categoryForRow = categoryForRow;
exports.buildSeatLayout = buildSeatLayout;
exports.SEATS_PER_ROW = 12;
exports.ROW_LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
function categoryForRow(rowIndex) {
    if (rowIndex < 2)
        return 'PLATINUM';
    if (rowIndex < 4)
        return 'GOLD';
    return 'SILVER';
}
/** Build the default A–H × 12-seat layout (96 seats) for a screen. */
function buildSeatLayout(totalSeats = exports.SEATS_PER_ROW * 8) {
    const seats = [];
    const rowCount = Math.ceil(totalSeats / exports.SEATS_PER_ROW);
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
        const rowLabel = exports.ROW_LABELS[rowIndex] ?? `R${rowIndex + 1}`;
        const seatsInRow = Math.min(exports.SEATS_PER_ROW, totalSeats - rowIndex * exports.SEATS_PER_ROW);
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
//# sourceMappingURL=seatLayout.js.map