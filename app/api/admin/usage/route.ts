import type { NextRequest } from "next/server";
import { requireSuperadmin } from "@/lib/server/auth";
import type { UsageLogDocument } from "@/lib/server/db-types";
import { errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";
import { serializeUsage } from "@/lib/server/serializers";

export async function GET(request: NextRequest) {
  try {
    await requireSuperadmin();
    const itemId = request.nextUrl.searchParams.get("itemId");
    const db = await getDb();
    const logs = await db
      .collection<UsageLogDocument>("usageLogs")
      .find(itemId ? { itemId } : {})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return Response.json({ usage: logs.map(serializeUsage) });
  } catch (error) {
    return errorResponse(error);
  }
}
