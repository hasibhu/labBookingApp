import {
  findUserByIdentifier,
  toPublicUser,
  verifyUserPassword,
} from "@/lib/server/auth";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readString } from "@/lib/server/http";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
} from "@/lib/server/mongodb";
import {
  AuthNotConfiguredError,
  isAuthConfigured,
  setSessionCookie,
} from "@/lib/server/session";

/**
 * Signs in with a username (email also works for older accounts).
 *
 * When the account exists but has no password yet, the response asks the
 * client to show the "choose a password" step instead of signing in.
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
    const password =
      typeof body.password === "string" ? body.password : "";

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      throw new ApiError(
        401,
        "invalid_credentials",
        "Username or password is incorrect.",
      );
    }

    if (user.active === false) {
      throw new ApiError(
        403,
        "account_deactivated",
        "This account has been deactivated. Ask a lab admin to reactivate it.",
      );
    }

    if (!user.passwordHash) {
      return Response.json({
        needsPasswordSetup: true,
        username: user.username ?? identifier.toLowerCase(),
      });
    }

    if (!password) {
      throw new ApiError(400, "password_required", "Enter your password.");
    }

    const valid = await verifyUserPassword(user, password);
    if (!valid) {
      throw new ApiError(
        401,
        "invalid_credentials",
        "Username or password is incorrect.",
      );
    }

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
