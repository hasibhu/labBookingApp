export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function bookingEndDate(dateISO: string, end: string): Date {
  const [year, month, day] = dateISO.split("-").map(Number);
  const [hours, minutes] = end.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function bookingExpiry(dateISO: string, end: string): Date {
  return addDays(bookingEndDate(dateISO, end), 90);
}

export function threadExpiry(now: Date): Date {
  return addDays(now, 30);
}
