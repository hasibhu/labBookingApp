import {
  changePassword,
  requireUser,
  toPublicUser,
} from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/errors";
import { readJson, readString } from "@/lib/server/http";
import {
  DatabaseNotConfiguredError,
  getDb,
  isDatabaseConfigured,
} from "@/lib/server/mongodb";
import {
  AuthNotConfiguredError,
  isAuthConfigured,
  setSessionCookie,
} from "@/lib/server/session";
import { logUsage } from "@/lib/server/usage";

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      throw new DatabaseNotConfiguredError();
    }
    if (!isAuthConfigured()) {
      throw new AuthNotConfiguredError();
    }

    const user = await requireUser();
    const body = await readJson(request);
    const currentPassword = readString(body.currentPassword, "Current password", {
      max: 200,
    });
    const newPassword = readString(body.newPassword, "New password", {
      min: 8,
      max: 200,
    });

    const updated = await changePassword(user, currentPassword, newPassword);
    const db = await getDb();
    await logUsage(db, {
      type: "password_changed",
      itemId: `user:${updated._id.toString()}`,
      itemName: updated.name,
      actorId: updated._id,
      actorName: updated.name,
      detail: `@${updated.username ?? updated.email}`,
    });

    await setSessionCookie({
      id: updated._id.toString(),
      role: updated.role,
      sessionVersion: updated.sessionVersion,
    });

    return Response.json({ user: toPublicUser(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}
