import { ObjectId } from "mongodb";
import type { RequestStatus, UserRole } from "@/lib/types";
import { requireUser } from "@/lib/server/auth";
import { canAccessThread } from "@/lib/server/access";
import type { ThreadDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readOneOf } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { serializeThread } from "@/lib/server/serializers";
import { threadExpiry } from "@/lib/server/time";

const STATUSES: RequestStatus[] = ["open", "resolved"];

async function loadThread(id: string, userId: string, role: UserRole) {
  if (!ObjectId.isValid(id)) {
    throw new ApiError(404, "request_not_found", "Request not found.");
  }

  const db = await getDb();
  const thread = await db
    .collection<ThreadDocument>("requests")
    .findOne({ _id: new ObjectId(id) });

  if (!thread || !canAccessThread(thread, userId, role)) {
    throw new ApiError(404, "request_not_found", "Request not found.");
  }

  return { db, thread };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { db, thread } = await loadThread(
      id,
      user._id.toString(),
      user.role,
    );

    await db.collection<ThreadDocument>("requests").updateOne(
      { _id: thread._id },
      { $set: { [`reads.${user._id.toString()}`]: new Date() } },
    );

    return Response.json({ thread: serializeThread(thread) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await readJson(request);
    const status = readOneOf<RequestStatus>(body.status, STATUSES, "status");
    const { db, thread } = await loadThread(
      id,
      user._id.toString(),
      user.role,
    );

    const now = new Date();
    await db.collection<ThreadDocument>("requests").updateOne(
      { _id: thread._id },
      {
        $set: {
          status,
          updatedAt: now,
          expiresAt: threadExpiry(now),
        },
      },
    );

    const updated = await db
      .collection<ThreadDocument>("requests")
      .findOne({ _id: thread._id });

    if (!updated) {
      throw new ApiError(404, "request_not_found", "Request not found.");
    }

    return Response.json({ thread: serializeThread(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}
