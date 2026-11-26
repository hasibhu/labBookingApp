import { ObjectId } from "mongodb";
import {
  assertCanManageAccount,
  assertNotSelf,
  requireAdmin,
} from "@/lib/server/auth";
import type { UserDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { serializeUser } from "@/lib/server/serializers";
import { logUsage } from "@/lib/server/usage";

type RouteContext = { params: Promise<{ id: string }> };

async function loadTarget(id: string): Promise<UserDocument> {
  if (!ObjectId.isValid(id)) {
    throw new ApiError(404, "user_not_found", "Account not found.");
  }

  const db = await getDb();
  const target = await db
    .collection<UserDocument>("users")
    .findOne({ _id: new ObjectId(id) });

  if (!target) {
    throw new ApiError(404, "user_not_found", "Account not found.");
  }
  return target;
}

/** Activates or deactivates an account. Deactivated users cannot sign in. */
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const actor = await requireAdmin();
    const { id } = await params;
    const body = await readJson(request);
    if (typeof body.active !== "boolean") {
      throw new ApiError(400, "validation_error", "Set active to true or false.");
    }

    const target = await loadTarget(id);
    assertNotSelf(actor, target, body.active ? "activate" : "deactivate");
    assertCanManageAccount(actor, target);

    const db = await getDb();
    const now = new Date();
    await db
      .collection<UserDocument>("users")
      .updateOne(
        { _id: target._id },
        { $set: { active: body.active, updatedAt: now } },
      );

    await logUsage(db, {
      type: body.active ? "user_activated" : "user_deactivated",
      itemId: `user:${target._id.toString()}`,
      itemName: target.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: `@${target.username ?? target.email}`,
    });

    return Response.json({
      user: serializeUser(
        { ...target, active: body.active, updatedAt: now },
        { includePhone: false },
      ),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Permanently removes the account. Bookings stay in the database so the
 * usage log remains accurate; the owner can no longer sign in.
 */
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const actor = await requireAdmin();
    const { id } = await params;
    const target = await loadTarget(id);
    assertNotSelf(actor, target, "delete");
    assertCanManageAccount(actor, target);

    const db = await getDb();
    await db.collection<UserDocument>("users").deleteOne({ _id: target._id });

    await logUsage(db, {
      type: "user_deleted",
      itemId: `user:${target._id.toString()}`,
      itemName: target.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: `@${target.username ?? target.email} removed`,
    });

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
