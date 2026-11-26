import type { Db } from "mongodb";
import { requireAdmin } from "@/lib/server/auth";
import { readItemFields, toLabItem } from "@/lib/server/catalog";
import type { EquipmentLocationDocument, ItemDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { logUsage } from "@/lib/server/usage";

type RouteContext = { params: Promise<{ id: string }> };

async function loadItem(db: Db, id: string): Promise<ItemDocument> {
  const item = await db.collection<ItemDocument>("items").findOne({ _id: id });
  if (!item) {
    throw new ApiError(404, "item_not_found", "That item does not exist.");
  }
  return item;
}

/** Edits a room or equipment. The kind cannot change, because bookings depend on it. */
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const actor = await requireAdmin();
    const { id } = await params;
    const body = await readJson(request);

    const db = await getDb();
    const existing = await loadItem(db, id);
    const fields = readItemFields(body, existing.kind);
    const now = new Date();

    const updated: ItemDocument = {
      ...existing,
      name: fields.name,
      description: fields.description,
      tags: fields.tags,
      tip: fields.tip,
      ...(fields.kind === "room"
        ? { sysadmin: fields.sysadmin }
        : { location: fields.location }),
      updatedAt: now,
      updatedBy: actor._id,
      updatedByName: actor.name,
    };

    await db.collection<ItemDocument>("items").replaceOne({ _id: id }, updated);
    await logUsage(db, {
      type: "item_updated",
      itemId: id,
      itemName: fields.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: existing.kind === "room" ? "Room details changed" : "Equipment details changed",
    });

    return Response.json({ item: toLabItem(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Removes a room or equipment that nothing refers to. Items with bookings,
 * assignments, requests or an expert are kept, so history stays readable.
 */
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const actor = await requireAdmin();
    const { id } = await params;

    const db = await getDb();
    const item = await loadItem(db, id);

    const [bookings, assignments, requests, experts] = await Promise.all([
      db.collection("bookings").countDocuments({
        $or: [{ itemId: id }, { roomId: id }, { equipmentId: id }],
      }),
      db.collection("assignments").countDocuments({ itemId: id }),
      db.collection("requests").countDocuments({ itemId: id }),
      db.collection("itemExperts").countDocuments({ _id: id }),
    ]);

    if (bookings + assignments + requests + experts > 0) {
      throw new ApiError(
        409,
        "item_in_use",
        `${item.name} is used by ${bookings} booking${bookings === 1 ? "" : "s"}, ${assignments} assignment${assignments === 1 ? "" : "s"}, ${requests} request${requests === 1 ? "" : "s"}${experts ? " and an expert" : ""}, so it cannot be deleted. Edit it instead.`,
        { bookings, assignments, requests, experts },
      );
    }

    await db.collection<ItemDocument>("items").deleteOne({ _id: id });
    await db
      .collection<EquipmentLocationDocument>("equipmentLocations")
      .deleteOne({ _id: id });

    await logUsage(db, {
      type: "item_deleted",
      itemId: id,
      itemName: item.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: item.kind === "room" ? "Room removed" : "Equipment removed",
    });

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
