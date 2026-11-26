import { requireUser } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";
import { getMessageSummary } from "@/lib/server/unread";

/** Badge numbers for the Messages tab. */
export async function GET() {
  try {
    const user = await requireUser();
    const db = await getDb();
    return Response.json(await getMessageSummary(db, user));
  } catch (error) {
    return errorResponse(error);
  }
}
