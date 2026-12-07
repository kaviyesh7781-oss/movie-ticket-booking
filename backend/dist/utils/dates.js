"use strict";
/** Date helpers. Show dates are stored at UTC midnight; times are Indian local (IST). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.todayISO = todayISO;
exports.addDaysISO = addDaysISO;
exports.parseDateOnly = parseDateOnly;
exports.dateOnly = dateOnly;
exports.showStartInstant = showStartInstant;
exports.addMinutesToTime = addMinutesToTime;
exports.hoursUntil = hoursUntil;
function todayISO() {
    return new Date().toISOString().slice(0, 10);
}
function addDaysISO(iso, days) {
    const date = new Date(`${iso}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
function parseDateOnly(value) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date: ${value}`);
    }
    return date;
}
function dateOnly(value) {
    return value.toISOString().slice(0, 10);
}
/** Combine a show date and HH:mm start time into an absolute instant (IST). */
function showStartInstant(showDate, startTime) {
    return new Date(`${dateOnly(showDate)}T${startTime}:00+05:30`);
}
function addMinutesToTime(time, minutes) {
    const [hours, mins] = time.split(':').map(Number);
    const total = (hours * 60 + mins + minutes) % (24 * 60);
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function hoursUntil(target, from = new Date()) {
    return (target.getTime() - from.getTime()) / (60 * 60 * 1000);
}
//# sourceMappingURL=dates.js.map