import { connection } from "next/server";
import { errorResponse } from "@/lib/server/errors";
import {
  isDatabaseConfigured,
  getDb,
} from "@/lib/server/mongodb";
import { isAuthConfigured } from "@/lib/server/session";

export async function GET() {
  // Health reflects the current environment and database connection, so it
  // must never be baked into the static build.
  await connection();

  try {
    const databaseConfigured = isDatabaseConfigured();
    let databaseConnected = false;

    if (databaseConfigured) {
      try {
        const db = await getDb();
        await db.command({ ping: 1 });
        databaseConnected = true;
      } catch {
        databaseConnected = false;
      }
    }

    return Response.json({
      databaseConfigured,
      databaseConnected,
      authConfigured: isAuthConfigured(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
