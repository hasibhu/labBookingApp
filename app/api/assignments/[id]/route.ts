import { ObjectId } from "mongodb";
import { requireSuperadmin } from "@/lib/server/auth";
import type { AssignmentDocument } from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { getDb } from "@/lib/server/mongodb";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireSuperadmin();
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      throw new ApiError(404, "assignment_not_found", "Assignment not found.");
    }

    const db = await getDb();
    const result = await db
      .collection<AssignmentDocument>("assignments")
      .deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new ApiError(404, "assignment_not_found", "Assignment not found.");
    }

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
