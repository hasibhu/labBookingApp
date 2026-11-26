import { connection } from "next/server";
import { listCatalog } from "@/lib/server/catalog";
import { errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";

/** Public list of rooms and equipment, read from the database. */
export async function GET() {
  await connection();

  try {
    const db = await getDb();
    return Response.json({ items: await listCatalog(db) });
  } catch (error) {
    return errorResponse(error);
  }
}
