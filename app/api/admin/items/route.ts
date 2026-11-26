import type { ItemKind } from "@/lib/types";
import { requireAdmin } from "@/lib/server/auth";
import { newItemId, readItemFields, toLabItem } from "@/lib/server/catalog";
import type { ItemDocument } from "@/lib/server/db-types";
import { errorResponse } from "@/lib/server/errors";
import { readJson, readOneOf } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { logUsage } from "@/lib/server/usage";

const KINDS: ItemKind[] = ["room", "equipment"];

/** Lab admins and the superadmin can add rooms and equipment. */
export async function POST(request: Request) {
  try {
    const actor = await requireAdmin();
    const body = await readJson(request);
    const kind = readOneOf<ItemKind>(body.kind, KINDS, "kind");
    const fields = readItemFields(body, kind);

    const db = await getDb();
    const items = db.collection<ItemDocument>("items");
    const id = await newItemId(db, fields.name);
    const order = (await items.countDocuments({})) + 1;
    const now = new Date();

    const document: ItemDocument = {
      _id: id,
      kind,
      name: fields.name,
      description: fields.description,
      tags: fields.tags,
      tip: fields.tip,
      ...(fields.kind === "room"
        ? { sysadmin: fields.sysadmin }
        : { location: fields.location }),
      order,
      createdAt: now,
      updatedAt: now,
      updatedBy: actor._id,
      updatedByName: actor.name,
    };

    await items.insertOne(document);
    await logUsage(db, {
      type: "item_created",
      itemId: id,
      itemName: fields.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: kind === "room" ? "Room added" : "Equipment added",
    });

    return Response.json({ item: toLabItem(document) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
