import { requireUser } from "@/lib/server/auth";
import { findItem } from "@/lib/server/catalog";
import type { BookingDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";
import { toISODate } from "@/lib/booking-utils";

/**
 * A small, non-sensitive schedule for one item. It powers "In use" and
 * "Next reservations" without exposing another user's experiment or email.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id } = await params;
    const item = await findItem(id);

    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const db = await getDb();
    const bookings = await db
      .collection<BookingDocument>("bookings")
      .find(
        {
          date: { $gte: toISODate(new Date()) },
          $or: [
            { roomId: item.id },
            { equipmentId: item.id },
            { itemId: item.id },
          ],
        },
        {
          projection: {
            _id: 1,
            date: 1,
            start: 1,
            end: 1,
            name: 1,
          },
        },
      )
      .sort({ date: 1, start: 1 })
      .limit(30)
      .toArray();

    return Response.json({
      bookings: bookings.map((booking) => ({
        id: booking._id.toString(),
        date: booking.date,
        start: booking.start,
        end: booking.end,
        name: booking.name,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
