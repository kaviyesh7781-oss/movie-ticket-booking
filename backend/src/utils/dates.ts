/** Date helpers. Show dates are stored at UTC midnight; times are Indian local (IST). */

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function parseDateOnly(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date: ${value}`);
  }
  return date;
}

export function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Combine a show date and HH:mm start time into an absolute instant (IST). */
export function showStartInstant(showDate: Date, startTime: string): Date {
  return new Date(`${dateOnly(showDate)}T${startTime}:00+05:30`);
}

export function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const total = (hours * 60 + mins + minutes) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hoursUntil(target: Date, from = new Date()): number {
  return (target.getTime() - from.getTime()) / (60 * 60 * 1000);
}
