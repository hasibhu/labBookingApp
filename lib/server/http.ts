import { ApiError } from "./errors";

export type JsonRecord = Record<string, unknown>;

export async function readJson(request: Request): Promise<JsonRecord> {
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new ApiError(400, "invalid_body", "Expected a JSON object.");
    }
    return value as JsonRecord;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(400, "invalid_body", "Invalid JSON body.");
  }
}

export function readString(
  value: unknown,
  label: string,
  { min = 1, max = 2000 }: { min?: number; max?: number } = {},
): string {
  if (typeof value !== "string") {
    throw new ApiError(400, "validation_error", `${label} is required.`);
  }

  const trimmed = value.trim();
  if (trimmed.length < min) {
    throw new ApiError(
      400,
      "validation_error",
      min === 1
        ? `${label} is required.`
        : `${label} must be at least ${min} characters.`,
    );
  }
  if (trimmed.length > max) {
    throw new ApiError(
      400,
      "validation_error",
      `${label} must be at most ${max} characters.`,
    );
  }

  return trimmed;
}

export function readOptionalString(
  value: unknown,
  label: string,
  { max = 2000 }: { max?: number } = {},
): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  return readString(value, label, { min: 0, max });
}

export function readEmail(value: unknown): string {
  const email = readString(value, "Email", { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, "validation_error", "Enter a valid email address.");
  }
  return email;
}

export function readUsername(value: unknown): string {
  const username = readString(value, "Username", {
    min: 3,
    max: 32,
  }).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
    throw new ApiError(
      400,
      "validation_error",
      "Username must be 3-32 characters using letters, numbers, dots, dashes or underscores.",
    );
  }
  return username;
}

export function readPhone(value: unknown): string {
  const phone = readString(value, "Phone number", { min: 6, max: 40 });
  if (!/^[+0-9() .-]+$/.test(phone)) {
    throw new ApiError(
      400,
      "validation_error",
      "Enter a valid phone number.",
    );
  }
  return phone;
}

export function readOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new ApiError(400, "validation_error", `Invalid ${label}.`);
  }
  return value as T;
}
