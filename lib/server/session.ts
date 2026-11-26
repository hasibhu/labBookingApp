import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { UserRole } from "@/lib/types";

export const SESSION_COOKIE = "labapp_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export class AuthNotConfiguredError extends Error {
  constructor() {
    super(
      "Authentication is not configured. Add AUTH_SECRET to the environment and restart the app.",
    );
    this.name = "AuthNotConfiguredError";
  }
}

export type SessionPayload = {
  sub: string;
  role: UserRole;
  /** Matches the account's sessionVersion; a password reset bumps it. */
  sv?: number;
  exp: number;
};

const ROLES: UserRole[] = ["superadmin", "admin", "user"];

export function isAuthConfigured(): boolean {
  return Boolean(process.env.AUTH_SECRET?.trim());
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret) {
    throw new AuthNotConfiguredError();
  }
  return secret;
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(
  user: { id: string; role: UserRole; sessionVersion?: number },
  now = Date.now(),
): string {
  const payload: SessionPayload = {
    sub: user.id,
    role: user.role,
    sv: user.sessionVersion ?? 0,
    exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  const expected = Buffer.from(sign(encoded));
  const received = Buffer.from(signature);

  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;

    if (
      typeof payload.sub !== "string" ||
      typeof payload.exp !== "number" ||
      typeof payload.role !== "string" ||
      !ROLES.includes(payload.role) ||
      payload.exp * 1000 <= Date.now()
    ) {
      return null;
    }

    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function readSession(): Promise<SessionPayload | null> {
  if (!isAuthConfigured()) {
    throw new AuthNotConfiguredError();
  }

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export async function setSessionCookie(user: {
  id: string;
  role: UserRole;
  sessionVersion?: number;
}): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
