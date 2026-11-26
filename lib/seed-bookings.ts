import type { Booking } from "./types";
import { toISODate } from "./booking-utils";

function weekdayOnOrAfter(from: Date, offset: number): Date {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let remaining = offset;

  while (true) {
    const weekday = date.getDay();
    if (weekday !== 0 && weekday !== 6) {
      if (remaining === 0) {
        return date;
      }
      remaining -= 1;
    }
    date.setDate(date.getDate() + 1);
  }
}

function weekdayBefore(from: Date, offset: number): Date {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let remaining = offset;

  while (true) {
    date.setDate(date.getDate() - 1);
    const weekday = date.getDay();
    if (weekday !== 0 && weekday !== 6) {
      if (remaining === 0) {
        return date;
      }
      remaining -= 1;
    }
  }
}

/**
 * A few realistic reservations so the frontend feels alive on first visit.
 * These are only written to localStorage until the user cancels or adds one.
 */
export function createSeedBookings(now: Date = new Date()): Booking[] {
  const createdAt = now.toISOString();

  return [
    {
      id: "seed_eeg_pilot",
      itemId: "eeg-lab-haus-1",
      itemName: "EEG lab Haus 1",
      itemKind: "room",
      roomId: "eeg-lab-haus-1",
      roomName: "EEG lab Haus 1",
      equipmentId: "stationary-eeg",
      equipmentName: "Stationary EEG",
      date: toISODate(weekdayOnOrAfter(now, 0)),
      start: "14:00",
      end: "16:00",
      name: "Mara Klein",
      email: "mara.klein@example.edu",
      phone: "+49 30 555 0101",
      experiment: "Visual attention EEG pilot",
      createdAt,
    },
    {
      id: "seed_small_room",
      itemId: "small-room",
      itemName: "Small room",
      itemKind: "room",
      roomId: "small-room",
      roomName: "Small room",
      equipmentId: "vr-pc-2",
      equipmentName: "VR PC 2",
      date: toISODate(weekdayOnOrAfter(now, 1)),
      start: "09:00",
      end: "10:30",
      name: "Priya Shah",
      email: "priya.shah@example.edu",
      phone: "+49 30 555 0102",
      experiment: "Think-aloud usability pilot",
      createdAt,
    },
    {
      id: "seed_vr_study",
      itemId: "vr-motion-capture-lab",
      itemName: "VR/motion capture lab",
      itemKind: "room",
      roomId: "vr-motion-capture-lab",
      roomName: "VR/motion capture lab",
      equipmentId: "motion-capture-system",
      equipmentName: "Motion capture system (8 cameras)",
      date: toISODate(weekdayOnOrAfter(now, 2)),
      start: "10:00",
      end: "12:30",
      name: "Jonas Weber",
      email: "jonas.weber@example.edu",
      phone: "+49 30 555 0103",
      experiment: "Locomotion study · session 3",
      createdAt,
    },
    {
      id: "seed_polar_h10",
      itemId: "polar-h10",
      itemName: "Polar H10 heart rate sensor",
      itemKind: "equipment",
      roomId: "small-room",
      roomName: "Small room",
      equipmentId: "polar-h10",
      equipmentName: "Polar H10 heart rate sensor",
      date: toISODate(weekdayBefore(now, 2)),
      start: "09:00",
      end: "11:00",
      name: "Jonas Weber",
      email: "jonas.weber@example.edu",
      phone: "+49 30 555 0103",
      experiment: "Stress response pilot",
      createdAt,
    },
  ];
}
