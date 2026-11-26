export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

type ApiErrorBody = {
  error?: unknown;
  code?: unknown;
  details?: unknown;
};

/**
 * Small fetch wrapper for the app's JSON routes. Cookies are same-origin, so
 * the HttpOnly session cookie travels automatically.
 */
export async function apiFetch<T>(
  input: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const body =
      data && typeof data === "object" ? (data as ApiErrorBody) : undefined;
    const message =
      typeof body?.error === "string"
        ? body.error
        : "Something went wrong. Please try again.";
    const code =
      typeof body?.code === "string" ? body.code : "request_failed";
    const details =
      body?.details && typeof body.details === "object"
        ? (body.details as Record<string, unknown>)
        : undefined;

    throw new ApiClientError(response.status, code, message, details);
  }

  return data as T;
}

export function isSetupError(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    (error.code === "backend_not_configured" ||
      error.code === "auth_not_configured")
  );
}

export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiClientError || error instanceof Error) {
    return error.message;
  }
  return fallback;
}
