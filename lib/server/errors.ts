import { MongoServerError } from "mongodb";
import { DatabaseNotConfiguredError } from "./mongodb";
import { AuthNotConfiguredError } from "./session";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json(
      {
        error: error.message,
        code: error.code,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.status },
    );
  }

  if (error instanceof DatabaseNotConfiguredError) {
    return Response.json(
      {
        error: error.message,
        code: "backend_not_configured",
      },
      { status: 503 },
    );
  }

  if (error instanceof AuthNotConfiguredError) {
    return Response.json(
      {
        error: error.message,
        code: "auth_not_configured",
      },
      { status: 503 },
    );
  }

  if (error instanceof MongoServerError && error.code === 11000) {
    return Response.json(
      {
        error: "That record already exists.",
        code: "duplicate",
      },
      { status: 409 },
    );
  }

  console.error("Unhandled API error:", error);
  return Response.json(
    { error: "Something went wrong. Please try again.", code: "server_error" },
    { status: 500 },
  );
}
