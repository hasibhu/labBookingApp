import { ObjectId } from "mongodb";
import { requireUser } from "@/lib/server/auth";
import { canAccessThread } from "@/lib/server/access";
import type { ThreadDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readString } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { createThreadMessage } from "@/lib/server/requests";
import { serializeThread } from "@/lib/server/serializers";
import { threadExpiry } from "@/lib/server/time";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      throw new ApiError(404, "request_not_found", "Request not found.");
    }

    const body = await readJson(request);
    const messageBody = readString(body.message, "Message", {
      min: 1,
      max: 4000,
    });

    const db = await getDb();
    const thread = await db
      .collection<ThreadDocument>("requests")
      .findOne({ _id: new ObjectId(id) });

    if (
      !thread ||
      !canAccessThread(thread, user._id.toString(), user.role)
    ) {
      throw new ApiError(404, "request_not_found", "Request not found.");
    }

    const now = new Date();
    const message = createThreadMessage({
      senderId: user._id,
      senderName: user.name,
      senderRole: user.role,
      body: messageBody,
      now,
    });

    await db.collection<ThreadDocument>("requests").updateOne(
      { _id: thread._id },
      {
        $push: { messages: message },
        $set: {
          status: "open",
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
