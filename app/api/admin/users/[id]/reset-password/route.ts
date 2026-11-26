import { ObjectId } from "mongodb";
import {
  assertCanManageAccount,
  assertNotSelf,
  requireAdmin,
} from "@/lib/server/auth";
import type { UserDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";
import { serializeUser } from "@/lib/server/serializers";
import { logUsage } from "@/lib/server/usage";

/**
 * Clears a user's password. The next sign-in attempt with their username asks
 * them to choose a new one. Used for forgotten passwords.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireAdmin();
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      throw new ApiError(404, "user_not_found", "Account not found.");
    }

    const db = await getDb();
    const users = db.collection<UserDocument>("users");
    const target = await users.findOne({ _id: new ObjectId(id) });
    if (!target) {
      throw new ApiError(404, "user_not_found", "Account not found.");
    }

    assertNotSelf(actor, target, "reset the password of");
    assertCanManageAccount(actor, target);

    if (!target.passwordHash) {
      throw new ApiError(
        409,
        "password_not_set",
        "This account does not have a password yet.",
      );
    }

    const now = new Date();
    const sessionVersion = (target.sessionVersion ?? 0) + 1;
    await users.updateOne(
      { _id: target._id },
      {
        $set: {
          passwordHash: null,
          passwordResetAt: now,
          passwordResetBy: actor._id,
          passwordResetByName: actor.name,
          sessionVersion,
          updatedAt: now,
        },
        $unset: { passwordSetAt: "" },
      },
    );

    await logUsage(db, {
      type: "password_reset",
      itemId: `user:${target._id.toString()}`,
      itemName: target.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: `@${target.username ?? target.email} · password cleared`,
    });

    const updated: UserDocument = {
      ...target,
      passwordHash: null,
      passwordResetAt: now,
      passwordResetBy: actor._id,
      passwordResetByName: actor.name,
      passwordSetAt: undefined,
      sessionVersion,
      updatedAt: now,
    };

    return Response.json({
      user: serializeUser(updated, { includePhone: false }),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
