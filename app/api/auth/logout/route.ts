import { errorResponse } from "@/lib/server/errors";
import { clearSessionCookie } from "@/lib/server/session";

export async function POST() {
  try {
    await clearSessionCookie();
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
