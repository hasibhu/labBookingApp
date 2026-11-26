import { ObjectId, type Filter } from "mongodb";
import { findItem } from "@/lib/server/catalog";
import { RESPONSIBILITY_LABELS, RESPONSIBILITY_TYPES } from "@/lib/request-types";
import type { RequestStatus, ResponsibilityType } from "@/lib/types";
import { requireUser } from "@/lib/server/auth";
import type { ThreadDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import {
  readJson,
  readOneOf,
  readOptionalString,
  readString,
} from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import {
  createThreadMessage,
  resolveAssignees,
} from "@/lib/server/requests";
import { serializeThread } from "@/lib/server/serializers";
import { threadExpiry } from "@/lib/server/time";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const db = await getDb();
    const url = new URL(request.url);
    const status = url.searchParams.get("status");

    const filter: Filter<ThreadDocument> = {};

    if (user.role !== "superadmin") {
      filter.$or = [
        { "createdBy.userId": user._id },
        { "assignees.userId": user._id },
      ];
    }

    if (status) {
      if (status !== "open" && status !== "resolved") {
        throw new ApiError(400, "validation_error", "Invalid status filter.");
      }
      filter.status = status as RequestStatus;
    }

    const threads = await db
      .collection<ThreadDocument>("requests")
      .find(filter)
      .sort({ updatedAt: -1 })
      .limit(200)
      .toArray();

    return Response.json({ threads: threads.map(serializeThread) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await readJson(request);
    const type = readOneOf<ResponsibilityType>(
      body.type,
      RESPONSIBILITY_TYPES,
      "request type",
    );
    const itemId = readString(body.itemId, "Item", { max: 120 });
    const item = await findItem(itemId);

    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const subject =
      readOptionalString(body.subject, "Subject", { max: 140 }) ||
      `${RESPONSIBILITY_LABELS[type]} · ${item.name}`;
    const messageBody = readString(body.message, "Message", {
      min: 10,
      max: 4000,
    });

    const db = await getDb();
    const assignees = await resolveAssignees(db, item.id, type);
    const now = new Date();

    const thread: ThreadDocument = {
      _id: new ObjectId(),
      type,
      itemId: item.id,
      itemName: item.name,
      subject,
      status: "open",
      createdBy: {
        userId: user._id,
        name: user.name,
        email: user.email,
      },
      assignees,
      messages: [
        createThreadMessage({
          senderId: user._id,
          senderName: user.name,
          senderRole: user.role,
          body: messageBody,
          now,
        }),
      ],
      createdAt: now,
      updatedAt: now,
      expiresAt: threadExpiry(now),
    };

    await db.collection<ThreadDocument>("requests").insertOne(thread);
    return Response.json(
      { thread: serializeThread(thread) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
