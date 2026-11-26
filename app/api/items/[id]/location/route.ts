import { requireUser } from "@/lib/server/auth";
import { findItem } from "@/lib/server/catalog";
import type { EquipmentLocationDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readString } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { logUsage } from "@/lib/server/usage";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const item = await findItem(id);

    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }
    if (item.kind !== "equipment") {
      throw new ApiError(
        400,
        "not_equipment",
        "Only equipment can be moved between locations.",
      );
    }

    const body = await readJson(request);
    const location = readString(body.location, "Location", { max: 120 });

    const db = await getDb();
    const collection =
      db.collection<EquipmentLocationDocument>("equipmentLocations");
    const previous = await collection.findOne({ _id: item.id });
    const now = new Date();

    await collection.updateOne(
      { _id: item.id },
      {
        $set: {
          location,
          updatedAt: now,
          updatedBy: user._id,
          updatedByName: user.name,
        },
      },
      { upsert: true },
    );

    await logUsage(db, {
      type: "location_changed",
      itemId: item.id,
      itemName: item.name,
      actorId: user._id,
      actorName: user.name,
      detail: previous
        ? `${previous.location} → ${location}`
        : `${item.location} → ${location}`,
    });

    return Response.json({
      location: {
        itemId: item.id,
        location,
        updatedAt: now.toISOString(),
        updatedByName: user.name,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
