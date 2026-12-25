/** Date helpers that operate in the user's local calendar (no UTC date drift). */

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromISODate(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function addMonths(date: Date, months: number): Date {
  const copy = new Date(date);
  copy.setDate(1);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function daysBetweenInclusive(from: string, to: string): number {
  const start = startOfDay(fromISODate(from)).getTime();
  const end = startOfDay(fromISODate(to)).getTime();
  return Math.round((end - start) / 86_400_000) + 1;
}

export function isValidISODate(value: string | undefined | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = fromISODate(value);
  return !Number.isNaN(date.getTime()) && toISODate(date) === value;
}
