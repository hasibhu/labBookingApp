import type { UserRole, UserStatus } from "@/lib/types";
import { USER_STATUSES } from "@/lib/request-types";
import { createUser, requireAdmin } from "@/lib/server/auth";
import type { UserDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import {
  readEmail,
  readJson,
  readOneOf,
  readPhone,
  readString,
  readUsername,
} from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { serializeUser } from "@/lib/server/serializers";
import { logUsage } from "@/lib/server/usage";

/** Admins can add members. Only the superadmin can add other admins. */
const CREATABLE_ROLES: UserRole[] = ["admin", "user"];

export async function GET() {
  try {
    await requireAdmin();
    const db = await getDb();
    const users = await db
      .collection<UserDocument>("users")
      .find({})
      .sort({ role: 1, name: 1 })
      .toArray();

    return Response.json({
      users: users.map((user) => serializeUser(user, { includePhone: false })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin();
    const body = await readJson(request);
    const name = readString(body.name, "Name", { max: 120 });
    const username = readUsername(body.username);
    const email = readEmail(body.email);
    const phone = readPhone(body.phone);
    const status = readOneOf<UserStatus>(body.status, USER_STATUSES, "status");

    const requestedRole = body.role ?? "user";
    if (actor.role !== "superadmin" && requestedRole !== "user") {
      throw new ApiError(
        403,
        "forbidden",
        "Only the superadmin can create admin accounts.",
      );
    }
    const role = readOneOf<UserRole>(requestedRole, CREATABLE_ROLES, "role");

    const db = await getDb();
    const existing = await db
      .collection<UserDocument>("users")
      .findOne({ $or: [{ email }, { username }] });
    if (existing) {
      throw existing.email === email
        ? new ApiError(
            409,
            "email_taken",
            "An account with that email already exists.",
          )
        : new ApiError(
            409,
            "username_taken",
            "That username is already in use.",
          );
    }

    let user;
    try {
      user = await createUser({ name, username, email, phone, status, role });
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new ApiError(
          409,
          "duplicate",
          "That email or username is already in use.",
        );
      }
      throw error;
    }

    await logUsage(db, {
      type: "user_created",
      itemId: `user:${user._id.toString()}`,
      itemName: user.name,
      actorId: actor._id,
      actorName: actor.name,
      detail: `@${username} · ${email}`,
    });

    return Response.json(
      { user: serializeUser(user, { includePhone: false }) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
