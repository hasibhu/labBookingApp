import type { Db, Filter } from "mongodb";
import type { ThreadDocument, UserDocument } from "./db-types";

export type MessageSummary = {
  /** "unsolved" for admins (open requests to handle), "new_replies" for members. */
  kind: "unsolved" | "new_replies";
  count: number;
};

export async function getMessageSummary(
  db: Db,
  user: UserDocument,
): Promise<MessageSummary> {
  const threads = db.collection<ThreadDocument>("requests");

  if (user.role === "superadmin" || user.role === "admin") {
    const filter: Filter<ThreadDocument> = { status: "open" };
    if (user.role === "admin") {
      filter["assignees.userId"] = user._id;
    }
    const count = await threads.countDocuments(filter);
    return { kind: "unsolved", count };
  }

  const me = user._id.toString();
  const candidates = await threads
    .find(
      { "createdBy.userId": user._id },
      { projection: { messages: { $slice: -1 }, reads: 1 } },
    )
    .toArray();

  let count = 0;
  for (const thread of candidates) {
    const last = thread.messages[0];
    if (!last || last.senderId.equals(user._id)) {
      continue;
    }

    const readAt = thread.reads?.[me];
    if (!readAt || last.createdAt > readAt) {
      count += 1;
    }
  }

  return { kind: "new_replies", count };
}
