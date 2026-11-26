import { requireUser, toPublicUser, updateProfile } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/errors";
import { readJson, readPhone, readString } from "@/lib/server/http";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
} from "@/lib/server/mongodb";
import {
  AuthNotConfiguredError,
  isAuthConfigured,
} from "@/lib/server/session";
import { getDb } from "@/lib/server/mongodb";
import { logUsage } from "@/lib/server/usage";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      throw new DatabaseNotConfiguredError();
    }
    if (!isAuthConfigured()) {
      throw new AuthNotConfiguredError();
    }

    const user = await requireUser();
    return Response.json({ user: toPublicUser(user) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      throw new DatabaseNotConfiguredError();
    }
    if (!isAuthConfigured()) {
      throw new AuthNotConfiguredError();
    }

    const user = await requireUser();
    const body = await readJson(request);
    const name = readString(body.name, "Name", { max: 120 });
    const phone = readPhone(body.phone);

    const updated = await updateProfile(user, { name, phone });
    const db = await getDb();
    await logUsage(db, {
      type: "profile_updated",
      itemId: `user:${updated._id.toString()}`,
      itemName: updated.name,
      actorId: updated._id,
      actorName: updated.name,
      detail: `@${updated.username ?? updated.email}`,
    });

    return Response.json({ user: toPublicUser(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}
