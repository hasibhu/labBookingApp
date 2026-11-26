import { getCurrentUser, toPublicUser } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/errors";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
} from "@/lib/server/mongodb";
import {
  AuthNotConfiguredError,
  isAuthConfigured,
} from "@/lib/server/session";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      throw new DatabaseNotConfiguredError();
    }
    if (!isAuthConfigured()) {
      throw new AuthNotConfiguredError();
    }

    const user = await getCurrentUser();
    const active = user && user.active !== false ? user : null;
    return Response.json({
      user: active ? toPublicUser(active) : null,
      backendAvailable: true,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
