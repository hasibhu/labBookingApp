import { ObjectId, type Filter } from "mongodb";
import type { PublicUser, UserRole, UserStatus } from "@/lib/types";
import { USER_STATUSES } from "@/lib/request-types";
import type { UserDocument } from "./db-types";
import { ApiError } from "./errors";
import { getDb } from "./mongodb";
import { hashPassword, verifyPassword } from "./passwords";
import { isAuthConfigured, readSession } from "./session";

function fallbackUsername(user: UserDocument): string {
  if (user.username) {
    return user.username;
  }
  const localPart = user.email.split("@")[0] ?? "";
  return localPart || user._id.toString();
}

function fallbackStatus(user: UserDocument): UserStatus {
  if (user.status && USER_STATUSES.includes(user.status)) {
    return user.status;
  }
  if (user.role === "superadmin") {
    return "head_of_lab";
  }
  if (user.role === "admin") {
    return "lab_manager";
  }
  return "phd";
}

export function toPublicUser(
  user: UserDocument,
  { includePhone = true }: { includePhone?: boolean } = {},
): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    username: fallbackUsername(user),
    email: user.email,
    phone: includePhone ? (user.phone ?? "") : undefined,
    status: fallbackStatus(user),
    role: user.role,
    active: user.active !== false,
    passwordSet: Boolean(user.passwordHash),
    passwordResetAt: user.passwordResetAt?.toISOString(),
    passwordResetByName: user.passwordResetByName,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function getCurrentUser(): Promise<UserDocument | null> {
  if (!isAuthConfigured()) {
    return null;
  }

  const session = await readSession();
  if (!session || !ObjectId.isValid(session.sub)) {
    return null;
  }

  const db = await getDb();
  const user = await db
    .collection<UserDocument>("users")
    .findOne({ _id: new ObjectId(session.sub) });

  if (!user || (session.sv ?? 0) !== (user.sessionVersion ?? 0)) {
    return null;
  }

  return user;
}

export async function requireUser(): Promise<UserDocument> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError(401, "unauthorized", "Sign in to continue.");
  }
  if (user.active === false) {
    throw new ApiError(
      403,
      "account_deactivated",
      "This account has been deactivated. Ask a lab admin to reactivate it.",
    );
  }
  return user;
}

export async function requireAdmin(): Promise<UserDocument> {
  const user = await requireUser();
  if (user.role !== "admin" && user.role !== "superadmin") {
    throw new ApiError(
      403,
      "forbidden",
      "Only lab admins can manage accounts.",
    );
  }
  return user;
}

export async function requireSuperadmin(): Promise<UserDocument> {
  const user = await requireUser();
  if (user.role !== "superadmin") {
    throw new ApiError(
      403,
      "forbidden",
      "Only the superadmin can manage this area.",
    );
  }
  return user;
}

export function canManageAccount(
  actor: UserDocument,
  target: UserDocument,
): boolean {
  if (actor.role === "superadmin") {
    return true;
  }
  if (actor.role === "admin") {
    return target.role === "user";
  }
  return false;
}

export function assertCanManageAccount(
  actor: UserDocument,
  target: UserDocument,
): void {
  if (!canManageAccount(actor, target)) {
    throw new ApiError(
      403,
      "forbidden",
      actor.role === "admin"
        ? "Admins can manage member accounts. Ask the superadmin to change an admin account."
        : "You cannot manage this account.",
    );
  }
}

export function assertNotSelf(
  actor: UserDocument,
  target: UserDocument,
  action: string,
): void {
  if (actor._id.equals(target._id)) {
    throw new ApiError(
      400,
      "cannot_modify_self",
      `You cannot ${action} your own account.`,
    );
  }
}

/**
 * Finds an account by username or, for older accounts, by email. The login
 * identifier is always lowercased so usernames are case-insensitive.
 */
export async function findUserByIdentifier(
  identifier: string,
): Promise<UserDocument | null> {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const db = await getDb();
  const filter: Filter<UserDocument> = normalized.includes("@")
    ? { email: normalized }
    : {
        $or: [{ username: normalized }, { email: normalized }],
      };

  return db.collection<UserDocument>("users").findOne(filter);
}

export async function verifyUserPassword(
  user: UserDocument,
  password: string,
): Promise<boolean> {
  if (!user.passwordHash) {
    return false;
  }
  return verifyPassword(password, user.passwordHash);
}

export async function createUser(input: {
  name: string;
  username: string;
  email: string;
  phone: string;
  status: UserStatus;
  role: UserRole;
}): Promise<UserDocument> {
  const db = await getDb();
  const now = new Date();
  const document: UserDocument = {
    _id: new ObjectId(),
    name: input.name,
    username: input.username,
    email: input.email,
    phone: input.phone,
    status: input.status,
    passwordHash: null,
    role: input.role,
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection<UserDocument>("users").insertOne(document);
  return document;
}

export async function setUserPassword(
  user: UserDocument,
  password: string,
): Promise<UserDocument> {
  const db = await getDb();
  const now = new Date();
  const passwordHash = await hashPassword(password);

  await db.collection<UserDocument>("users").updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash,
        passwordSetAt: now,
        updatedAt: now,
      },
    },
  );

  return {
    ...user,
    passwordHash,
    passwordSetAt: now,
    updatedAt: now,
  };
}

export async function updateProfile(
  user: UserDocument,
  input: { name: string; phone: string; status: UserStatus },
): Promise<UserDocument> {
  const db = await getDb();
  const now = new Date();

  await db.collection<UserDocument>("users").updateOne(
    { _id: user._id },
    {
      $set: {
        name: input.name,
        phone: input.phone,
        status: input.status,
        updatedAt: now,
      },
    },
  );

  return {
    ...user,
    name: input.name,
    phone: input.phone,
    status: input.status,
    updatedAt: now,
  };
}

export async function changePassword(
  user: UserDocument,
  currentPassword: string,
  newPassword: string,
): Promise<UserDocument> {
  if (!user.passwordHash) {
    throw new ApiError(
      400,
      "password_not_set",
      "This account does not have a password yet. Use first sign-in instead.",
    );
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(
      401,
      "invalid_current_password",
      "Current password is incorrect.",
    );
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "password_unchanged",
      "Choose a password different from the current one.",
    );
  }

  const db = await getDb();
  const now = new Date();
  const passwordHash = await hashPassword(newPassword);
  const sessionVersion = (user.sessionVersion ?? 0) + 1;

  await db.collection<UserDocument>("users").updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash,
        passwordSetAt: now,
        sessionVersion,
        updatedAt: now,
      },
      $unset: {
        passwordResetAt: "",
        passwordResetBy: "",
        passwordResetByName: "",
      },
    },
  );

  return {
    ...user,
    passwordHash,
    passwordSetAt: now,
    sessionVersion,
    updatedAt: now,
    passwordResetAt: undefined,
    passwordResetBy: undefined,
    passwordResetByName: undefined,
  };
}
