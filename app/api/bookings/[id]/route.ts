import { ObjectId } from "mongodb";
import { requireUser } from "@/lib/server/auth";
import type { BookingDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";
import { logUsage } from "@/lib/server/usage";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      throw new ApiError(404, "booking_not_found", "Booking not found.");
    }

    const db = await getDb();
    const booking = await db
      .collection<BookingDocument>("bookings")
      .findOne({ _id: new ObjectId(id) });

    if (!booking) {
      throw new ApiError(404, "booking_not_found", "Booking not found.");
    }

    if (
      booking.userId.toString() !== user._id.toString() &&
      user.role !== "superadmin"
    ) {
      throw new ApiError(
        403,
        "forbidden",
        "You can only cancel your own bookings.",
      );
    }

    await db
      .collection<BookingDocument>("bookings")
      .deleteOne({ _id: booking._id });

    await logUsage(db, {
      type: "booking_cancelled",
      itemId: booking.itemId,
      itemName: booking.itemName,
      actorId: user._id,
      actorName: user.name,
      detail: `${booking.date} ${booking.start}-${booking.end}`,
    });

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
