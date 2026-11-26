import { createSeedBookings } from "./seed-bookings";
import type { Booking } from "./types";

// v2: bookings always hold a room and an equipment item plus a phone number.
// Older v1 demo data is ignored rather than migrated.
const STORAGE_KEY = "labapp:bookings:v2";
const EMPTY_BOOKINGS: Booking[] = [];

let snapshot: Booking[] | null = null;
const listeners = new Set<() => void>();

function isBooking(value: unknown): value is Booking {
  if (!value || typeof value !== "object") {
    return false;
  }

  const booking = value as Record<string, unknown>;
  return (
    typeof booking.id === "string" &&
    typeof booking.itemId === "string" &&
    typeof booking.itemName === "string" &&
    (booking.itemKind === "room" || booking.itemKind === "equipment") &&
    typeof booking.roomId === "string" &&
    typeof booking.roomName === "string" &&
    typeof booking.equipmentId === "string" &&
    typeof booking.equipmentName === "string" &&
    typeof booking.date === "string" &&
    typeof booking.start === "string" &&
    typeof booking.end === "string" &&
    typeof booking.name === "string" &&
    typeof booking.email === "string" &&
    typeof booking.phone === "string" &&
    typeof booking.experiment === "string" &&
    typeof booking.createdAt === "string"
  );
}

function readStoredBookings(): Booking[] | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }

    return parsed.filter(isBooking);
  } catch {
    return null;
  }
}

function persist(bookings: Booking[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Storage can be unavailable in private browsing or when the quota is full.
  }
}

function loadSnapshot(): Booking[] {
  if (typeof window === "undefined") {
    return EMPTY_BOOKINGS;
  }

  if (snapshot === null) {
    snapshot = readStoredBookings() ?? createSeedBookings();
  }

  return snapshot;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeToBookings(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBookingsSnapshot(): Booking[] {
  return loadSnapshot();
}

export function getBookingsServerSnapshot(): Booking[] {
  return EMPTY_BOOKINGS;
}

export function persistBookings(bookings: Booking[]): void {
  persist(bookings);
}

export function cancelBooking(id: string): void {
  const current = loadSnapshot();
  const next = current.filter((booking) => booking.id !== id);

  if (next.length === current.length) {
    return;
  }

  snapshot = next;
  persist(next);
  emit();
}
