import type { Db } from "mongodb";
import { allItems } from "@/lib/lab-data";
import type { ItemDocument } from "./db-types";

/**
 * Copies the built-in rooms and equipment into MongoDB once. Later restarts
 * skip this, so admin edits and deletions are never overwritten.
 */
export async function seedCatalog(db: Db): Promise<void> {
  const state = db.collection<{ _id: string; seededAt: Date }>("catalogState");
  if (await state.findOne({ _id: "seed" })) {
    return;
  }

  const items = db.collection<ItemDocument>("items");
  const now = new Date();

  for (const [order, item] of allItems.entries()) {
    const document: ItemDocument = {
      _id: item.id,
      kind: item.kind,
      name: item.name,
      description: item.description,
      tags: item.tags,
      tip: item.tip,
      ...(item.kind === "room"
        ? { sysadmin: item.sysadmin }
        : { location: item.location }),
      order,
      createdAt: now,
      updatedAt: now,
    };
    const { _id, ...fields } = document;
    await items.updateOne({ _id }, { $setOnInsert: fields }, { upsert: true });
  }

  await state.updateOne(
    { _id: "seed" },
    { $set: { seededAt: now } },
    { upsert: true },
  );
}
