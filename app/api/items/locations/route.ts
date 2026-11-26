import type { EquipmentLocationDocument } from "@/lib/server/db-types";
import { errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";

export async function GET() {
  try {
    const db = await getDb();
    const locations = await db
      .collection<EquipmentLocationDocument>("equipmentLocations")
      .find({})
      .toArray();

    return Response.json({
      locations: locations.map((location) => ({
        itemId: location._id,
        location: location.location,
        updatedAt: location.updatedAt.toISOString(),
        updatedByName: location.updatedByName,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
