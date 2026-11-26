import { ObjectId, type Db } from "mongodb";
import {
  ALL_TIME_SLOTS,
  getEarliestStartMinutes,
  parseISODate,
  timeToMinutes,
  toISODate,
} from "@/lib/booking-utils";
import type { LabItem } from "@/lib/types";
import type { BookingDocument } from "./db-types";
import { ApiError } from "./errors";
import type { UserDocument } from "./db-types";
import { readString, type JsonRecord } from "./http";
import { bookingExpiry } from "./time";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

type CatalogItem = LabItem;
export type ItemLookup = (id: string) => Promise<LabItem | undefined>;

export type ValidatedBooking = {
  /** Optional companion items; a booking may reserve only a room or only equipment. */
  room?: CatalogItem;
  equipment?: CatalogItem;
  /** The item the booking was started from, used for navigation. */
  primaryItem: CatalogItem;
  date: string;
  start: string;
  end: string;
  experiment: string;
  expiresAt: Date;
};

export type BookerProfile = {
  name: string;
  email: string;
  phone: string;
};

/**
 * Name, email and phone come from the signed-in account, never from the
 * request. A booking cannot be made until the profile has a phone number.
 */
export function bookerProfile(user: UserDocument): BookerProfile {
  const phone = user.phone?.trim() ?? "";
  if (!phone) {
    throw new ApiError(
      400,
      "profile_incomplete",
      "Your profile has no phone number yet. Ask a lab admin to add one before you book.",
    );
  }

  return { name: user.name, email: user.email, phone };
}

export function validateDate(value: unknown): string {
  const date = readString(value, "Date", { max: 10 });
  if (!DATE_PATTERN.test(date) || toISODate(parseISODate(date)) !== date) {
    throw new ApiError(400, "validation_error", "Choose a valid day.");
  }
  return date;
}

export function validateTime(value: unknown, label: string): string {
  const time = readString(value, label, { max: 5 });
  if (!TIME_PATTERN.test(time) || !ALL_TIME_SLOTS.includes(time)) {
    throw new ApiError(
      400,
      "validation_error",
      `${label} must be a 30-minute lab slot.`,
    );
  }
  return time;
}

async function readOptionalItem(
  value: unknown,
  label: string,
  expectedKind: "room" | "equipment",
  lookup: ItemLookup,
): Promise<CatalogItem | undefined> {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const itemId = readString(value, label, { max: 120 });
  const item = await lookup(itemId);
  if (!item) {
    throw new ApiError(404, "item_not_found", `${label} does not exist.`);
  }
  if (item.kind !== expectedKind) {
    throw new ApiError(
      400,
      "validation_error",
      `${label} must be a ${expectedKind}.`,
    );
  }
  return item;
}

export async function validateBookingBody(
  body: JsonRecord,
  lookup: ItemLookup,
): Promise<ValidatedBooking> {
  const room = await readOptionalItem(body.roomId, "Room", "room", lookup);
  const equipment = await readOptionalItem(
    body.equipmentId,
    "Equipment",
    "equipment",
    lookup,
  );

  const primaryItemId = readString(body.itemId, "Item", { max: 120 });
  const primaryItem = await lookup(primaryItemId);
  if (!primaryItem) {
    throw new ApiError(404, "item_not_found", "That item does not exist.");
  }

  const date = validateDate(body.date);
  const parsedDate = parseISODate(date);
  const weekday = parsedDate.getDay();
  if (weekday === 0 || weekday === 6) {
    throw new ApiError(
      400,
      "validation_error",
      "Bookings are only available on weekdays.",
    );
  }

  const today = toISODate(new Date());
  if (date < today) {
    throw new ApiError(
      400,
      "validation_error",
      "Choose today or a future weekday.",
    );
  }

  const start = validateTime(body.start, "Start time");
  const end = validateTime(body.end, "End time");
  if (timeToMinutes(end) <= timeToMinutes(start)) {
    throw new ApiError(
      400,
      "validation_error",
      "End time must be after the start time.",
    );
  }

  if (date === today) {
    const earliest = getEarliestStartMinutes(new Date());
    if (timeToMinutes(start) < earliest) {
      throw new ApiError(
        400,
        "validation_error",
        "Choose a time in the future.",
      );
    }
  }

  return {
    room,
    equipment,
    primaryItem,
    date,
    start,
    end,
    experiment: readString(body.experiment, "Experiment", {
      min: 3,
      max: 500,
    }),
    expiresAt: bookingExpiry(date, end),
  };
}

export type BookingConflict = {
  date: string;
  start: string;
  end: string;
  roomName: string;
  equipmentName: string;
  bookedBy: string;
  /** Which of the requested items is already taken. */
  busy: Array<"room" | "equipment">;
};

/**
 * Explains a clash in terms the user can act on: which requested item is
 * taken, when, and by whom. Contact details are never included.
 */
export function describeConflict(
  conflict: BookingDocument,
  room?: CatalogItem,
  equipment?: CatalogItem,
): BookingConflict {
  const busy: Array<"room" | "equipment"> = [];
  if (room && (conflict.roomId === room.id || conflict.itemId === room.id)) {
    busy.push("room");
  }
  if (
    equipment &&
    (conflict.equipmentId === equipment.id || conflict.itemId === equipment.id)
  ) {
    busy.push("equipment");
  }

  return {
    date: conflict.date,
    start: conflict.start,
    end: conflict.end,
    roomName: conflict.roomName ?? (conflict.itemKind === "room" ? conflict.itemName : (room?.name ?? "")),
    equipmentName:
      conflict.equipmentName ??
      (conflict.itemKind === "equipment" ? conflict.itemName : (equipment?.name ?? "")),
    bookedBy: conflict.name,
    busy: busy.length > 0 ? busy : ["room", "equipment"],
  };
}

export function conflictMessage(conflict: BookingConflict): string {
  const taken = conflict.busy
    .map((item) => (item === "room" ? conflict.roomName : conflict.equipmentName))
    .join(" and ");
  return `${taken} ${conflict.busy.length > 1 ? "are" : "is"} already booked from ${conflict.start} to ${conflict.end}. Choose another time.`;
}

/**
 * A room and its equipment are both reserved. A conflict exists when either
 * side of the pair is already booked for an overlapping slot.
 */
export async function findConflict(
  db: Db,
  roomId: string | undefined,
  equipmentId: string | undefined,
  date: string,
  start: string,
  end: string,
): Promise<BookingDocument | null> {
  const itemIds = [roomId, equipmentId].filter(Boolean) as string[];
  if (itemIds.length === 0) {
    return null;
  }

  return db.collection<BookingDocument>("bookings").findOne({
    date,
    start: { $lt: end },
    end: { $gt: start },
    $or: [
      { roomId: { $in: itemIds } },
      { equipmentId: { $in: itemIds } },
      // Supports bookings created before room/equipment pairs existed.
      { itemId: { $in: itemIds } },
    ],
  });
}

export function asObjectId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}
