import { ObjectId } from "mongodb";
import type { BookingDocument } from "@/lib/server/db-types";
import { requireUser } from "@/lib/server/auth";
import { findItem } from "@/lib/server/catalog";
import {
  bookerProfile,
  conflictMessage,
  describeConflict,
  findConflict,
  validateBookingBody,
} from "@/lib/server/bookings";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { serializeBooking } from "@/lib/server/serializers";
import { logUsage } from "@/lib/server/usage";

export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();
    const bookings = await db
      .collection<BookingDocument>("bookings")
      .find({ userId: user._id })
      .sort({ date: 1, start: 1 })
      .toArray();

    return Response.json({ bookings: bookings.map(serializeBooking) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(request);
    const input = await validateBookingBody(body, findItem);
    const profile = bookerProfile(user);
    const db = await getDb();

    const conflict = await findConflict(
      db,
      input.room?.id,
      input.equipment?.id,
      input.date,
      input.start,
      input.end,
    );
    if (conflict) {
      const details = describeConflict(conflict, input.room, input.equipment);
      throw new ApiError(
        409,
        "booking_conflict",
        conflictMessage(details),
        { conflict: details },
      );
    }

    const now = new Date();
    const document: BookingDocument = {
      _id: new ObjectId(),
      userId: user._id,
      itemId: input.primaryItem.id,
      itemName: input.primaryItem.name,
      itemKind: input.primaryItem.kind,
      roomId: input.room?.id ?? "",
      roomName: input.room?.name ?? "",
      equipmentId: input.equipment?.id ?? "",
      equipmentName: input.equipment?.name ?? "",
      date: input.date,
      start: input.start,
      end: input.end,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      experiment: input.experiment,
      createdAt: now,
      expiresAt: input.expiresAt,
    };

    await db.collection<BookingDocument>("bookings").insertOne(document);
    await logUsage(db, {
      type: "booking_created",
      itemId: input.primaryItem.id,
      itemName: input.primaryItem.name,
      actorId: user._id,
      actorName: user.name,
      detail: `${input.date} ${input.start}-${input.end}`,
    });

    return Response.json(
      { booking: serializeBooking(document) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
