import {
  findUserByIdentifier,
  setUserPassword,
  toPublicUser,
} from "@/lib/server/auth";
import { ApiError, errorResponse } from "@/lib/server/errors";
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

/**
 * First-time password setup. Only accounts without a password can use this;
 * an admin reset clears the password so the user can choose a new one here.
 */
export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      throw new DatabaseNotConfiguredError();
    }
    if (!isAuthConfigured()) {
      throw new AuthNotConfiguredError();
    }

    const body = await readJson(request);
    const identifier = readString(body.identifier ?? body.username, "Username", {
      max: 254,
    });
    const password = readString(body.password, "Password", {
      min: 8,
      max: 200,
    });

    const existing = await findUserByIdentifier(identifier);
    if (!existing) {
      throw new ApiError(
        404,
        "account_not_found",
        "No account uses that username.",
      );
    }
    if (existing.active === false) {
      throw new ApiError(
        403,
        "account_deactivated",
        "This account has been deactivated. Ask a lab admin to reactivate it.",
      );
    }
    if (existing.passwordHash) {
      throw new ApiError(
        409,
        "password_already_set",
        "This account already has a password. Sign in with it instead.",
      );
    }

    const user = await setUserPassword(existing, password);
    const db = await getDb();
    await logUsage(db, {
      type: "password_set",
      itemId: "account",
      itemName: "Account",
      actorId: user._id,
      actorName: user.name,
      detail: `${user.username ?? user.email} chose a password`,
    });

    await setSessionCookie({
      id: user._id.toString(),
      role: user.role,
      sessionVersion: user.sessionVersion,
    });
    return Response.json({ user: toPublicUser(user) });
  } catch (error) {
    return errorResponse(error);
  }
}
