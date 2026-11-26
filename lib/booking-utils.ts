import type { Booking, BookingStatus } from "./types";

export const LAB_OPEN_MINUTES = 8 * 60;
export const LAB_CLOSE_MINUTES = 20 * 60;
export const SLOT_MINUTES = 30;

export const WEEKDAY_SHORT = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type DayOption = {
  iso: string;
  label: string;
  weekday: string;
  day: string;
  month: string;
  isToday: boolean;
};

export type BookingWithStatus = {
  booking: Booking;
  status: BookingStatus;
};

function pad2(value: number): string {
  return value.toString().padStart(2, "0");
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}`;
}

export function parseISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

export function addMinutesToTime(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

export function formatDay(isoDate: string): string {
  const date = parseISODate(isoDate);
  return `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()} ${
    MONTH_SHORT[date.getMonth()]
  }`;
}

export function getDayTile(isoDate: string): {
  weekday: string;
  day: string;
  month: string;
} {
  const date = parseISODate(isoDate);
  return {
    weekday: WEEKDAY_SHORT[date.getDay()].toUpperCase(),
    day: pad2(date.getDate()),
    month: MONTH_SHORT[date.getMonth()].toUpperCase(),
  };
}

export function getUpcomingWeekdays(
  count: number,
  from: Date = new Date(),
): DayOption[] {
  const days: DayOption[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const today = toISODate(from);

  while (days.length < count) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) {
      const iso = toISODate(cursor);
      days.push({
        iso,
        label: `${WEEKDAY_SHORT[weekday]} ${cursor.getDate()} ${
          MONTH_SHORT[cursor.getMonth()]
        }`,
        weekday: WEEKDAY_SHORT[weekday],
        day: String(cursor.getDate()),
        month: MONTH_SHORT[cursor.getMonth()],
        isToday: iso === today,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
}

function getAllTimeSlots(): string[] {
  const slots: string[] = [];
  for (
    let minutes = LAB_OPEN_MINUTES;
    minutes <= LAB_CLOSE_MINUTES;
    minutes += SLOT_MINUTES
  ) {
    slots.push(minutesToTime(minutes));
  }
  return slots;
}

export const ALL_TIME_SLOTS = getAllTimeSlots();
export const START_TIME_SLOTS = ALL_TIME_SLOTS.slice(0, -1);
export const END_TIME_SLOTS = ALL_TIME_SLOTS.slice(1);

export function getEarliestStartMinutes(now: Date): number {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const earliest = Math.ceil((nowMinutes + 5) / SLOT_MINUTES) * SLOT_MINUTES;
  return Math.max(earliest, LAB_OPEN_MINUTES);
}

export function getStartOptionsForDate(
  isoDate: string,
  now: Date,
): string[] {
  if (isoDate !== toISODate(now)) {
    return START_TIME_SLOTS;
  }

  const earliest = getEarliestStartMinutes(now);
  return START_TIME_SLOTS.filter(
    (slot) => timeToMinutes(slot) >= earliest,
  );
}

export function getEndOptionsForDate(start: string): string[] {
  if (!start) {
    return [];
  }

  const startMinutes = timeToMinutes(start);
  return END_TIME_SLOTS.filter(
    (slot) => timeToMinutes(slot) > startMinutes,
  );
}

/**
 * A booking involves both its room and its equipment, so an item matches when
 * it is either side of the pair (or the item the booking started from).
 */
export function bookingInvolvesItem(booking: Booking, itemId: string): boolean {
  return (
    booking.roomId === itemId ||
    booking.equipmentId === itemId ||
    booking.itemId === itemId
  );
}

export function findBookingConflict(
  bookings: Booking[],
  itemIds: string[],
  isoDate: string,
  start: string,
  end: string,
  ignoreId?: string,
): Booking | undefined {
  if (!start || !end) {
    return undefined;
  }

  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  if (endMinutes <= startMinutes) {
    return undefined;
  }

  return bookings.find((booking) => {
    if (
      booking.id === ignoreId ||
      booking.date !== isoDate ||
      !itemIds.some((itemId) => bookingInvolvesItem(booking, itemId))
    ) {
      return false;
    }

    return (
      timeToMinutes(booking.start) < endMinutes &&
      timeToMinutes(booking.end) > startMinutes
    );
  });
}

export function countBookingsOnDate(
  bookings: Booking[],
  itemId: string,
  isoDate: string,
): number {
  return bookings.filter(
    (booking) =>
      bookingInvolvesItem(booking, itemId) && booking.date === isoDate,
  ).length;
}

function bookingStart(booking: Booking): Date {
  const date = parseISODate(booking.date);
  const [hours, minutes] = booking.start.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function bookingEnd(booking: Booking): Date {
  const date = parseISODate(booking.date);
  const [hours, minutes] = booking.end.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function getBookingStatus(
  booking: Booking,
  now: Date,
): BookingStatus {
  const start = bookingStart(booking);
  const end = bookingEnd(booking);

  if (now >= start && now < end) {
    return "ongoing";
  }
  if (now < start) {
    return "upcoming";
  }
  return "past";
}

export function splitBookings(
  bookings: Booking[],
  now: Date,
): { upcoming: BookingWithStatus[]; past: BookingWithStatus[] } {
  const upcoming: BookingWithStatus[] = [];
  const past: BookingWithStatus[] = [];

  for (const booking of bookings) {
    const status = getBookingStatus(booking, now);
    if (status === "past") {
      past.push({ booking, status });
    } else {
      upcoming.push({ booking, status });
    }
  }

  upcoming.sort(
    (a, b) =>
      bookingStart(a.booking).getTime() - bookingStart(b.booking).getTime(),
  );
  past.sort(
    (a, b) => bookingEnd(b.booking).getTime() - bookingEnd(a.booking).getTime(),
  );

  return { upcoming, past };
}

export function getActiveBooking(
  bookings: Booking[],
  itemId: string,
  now: Date,
): Booking | undefined {
  return bookings
    .filter(
      (booking) =>
        bookingInvolvesItem(booking, itemId) &&
        getBookingStatus(booking, now) === "ongoing",
    )
    .sort(
      (a, b) => bookingEnd(b).getTime() - bookingEnd(a).getTime(),
    )[0];
}

export function getUpcomingBookingsForItem(
  bookings: Booking[],
  itemId: string,
  now: Date,
): Booking[] {
  return bookings
    .filter(
      (booking) =>
        bookingInvolvesItem(booking, itemId) &&
        getBookingStatus(booking, now) !== "past",
    )
    .sort(
      (a, b) => bookingStart(a).getTime() - bookingStart(b).getTime(),
    );
}

export function getUpcomingCount(
  bookings: Booking[],
  now: Date,
): number {
  return bookings.filter(
    (booking) => getBookingStatus(booking, now) !== "past",
  ).length;
}

export function getDurationLabel(start: string, end: string): string {
  const minutes = timeToMinutes(end) - timeToMinutes(start);
  if (minutes <= 0) {
    return "";
  }

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours === 0) {
    return `${remainder} min`;
  }
  if (remainder === 0) {
    return `${hours} h`;
  }
  return `${hours} h ${remainder} min`;
}
