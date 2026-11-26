import { ObjectId, type Db } from "mongodb";
import type { UsageEventType } from "@/lib/types";
import type { UsageLogDocument } from "./db-types";
import { addDays } from "./time";

export async function logUsage(
  db: Db,
  input: {
    type: UsageEventType;
    itemId: string;
    itemName: string;
    actorId?: ObjectId;
    actorName: string;
    detail: string;
  },
): Promise<void> {
  const now = new Date();
  const log: UsageLogDocument = {
    _id: new ObjectId(),
    type: input.type,
    itemId: input.itemId,
    itemName: input.itemName,
    actorId: input.actorId,
    actorName: input.actorName,
    detail: input.detail,
    createdAt: now,
    expiresAt: addDays(now, 90),
  };

  await db.collection<UsageLogDocument>("usageLogs").insertOne(log);
}
