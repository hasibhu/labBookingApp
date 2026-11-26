import { connection, type NextRequest } from "next/server";
import type { BookingDocument } from "@/lib/server/db-types";
import { requireUser } from "@/lib/server/auth";
import { validateDate } from "@/lib/server/bookings";
import { findItem } from "@/lib/server/catalog";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";

/**
 * Busy slots for one or more items on a day. Pass `itemIds=a,b` to get the
 * combined busy times for a room and its equipment in one request.
 */
export async function GET(request: NextRequest) {
  // Availability always depends on the query string and live bookings, so this
  // route must run per request rather than during static prerendering.
  await connection();

  try {
    await requireUser();
    const rawIds =
      request.nextUrl.searchParams.get("itemIds") ??
      request.nextUrl.searchParams.get("itemId") ??
      "";
    const itemIds = [...new Set(rawIds.split(",").map((id) => id.trim()))]
      .filter(Boolean);

    if (itemIds.length === 0 || itemIds.length > 2) {
      throw new ApiError(400, "validation_error", "Choose one or two items.");
    }
    const found = await Promise.all(itemIds.map((id) => findItem(id)));
    if (found.some((item) => !item)) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const date = validateDate(request.nextUrl.searchParams.get("date"));
    const db = await getDb();
    const bookings = await db
      .collection<BookingDocument>("bookings")
      .find(
        {
          date,
          $or: [
            { roomId: { $in: itemIds } },
            { equipmentId: { $in: itemIds } },
            { itemId: { $in: itemIds } },
          ],
        },
        {
          projection: {
            _id: 1,
            start: 1,
            end: 1,
            roomId: 1,
            roomName: 1,
            equipmentId: 1,
            equipmentName: 1,
            itemId: 1,
            itemName: 1,
            itemKind: 1,
            name: 1,
          },
        },
      )
      .sort({ start: 1 })
      .toArray();

    return Response.json({
      bookings: bookings.map((booking) => ({
        id: booking._id.toString(),
        start: booking.start,
        end: booking.end,
        roomId: booking.roomId ?? (booking.itemKind === "room" ? booking.itemId : ""),
        roomName: booking.roomName ?? (booking.itemKind === "room" ? booking.itemName : ""),
        equipmentId: booking.equipmentId ?? (booking.itemKind === "equipment" ? booking.itemId : ""),
        equipmentName: booking.equipmentName ?? (booking.itemKind === "equipment" ? booking.itemName : ""),
        bookedBy: booking.name,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
