import { ObjectId, type Filter } from "mongodb";
import { findItem } from "@/lib/server/catalog";
import {
  RESPONSIBILITY_TYPES,
} from "@/lib/request-types";
import type { ResponsibilityType } from "@/lib/types";
import { requireSuperadmin, requireUser } from "@/lib/server/auth";
import type {
  AssignmentDocument,
  UserDocument,
} from "@/lib/server/db-types";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readOneOf, readString } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";
import { serializeAssignment } from "@/lib/server/serializers";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const db = await getDb();
    const itemId = new URL(request.url).searchParams.get("itemId");
    const filter: Filter<AssignmentDocument> = {};

    if (itemId) {
      if (!(await findItem(itemId))) {
        throw new ApiError(404, "item_not_found", "That item does not exist.");
      }
      filter.itemId = itemId;
    }

    if (user.role !== "superadmin") {
      filter.adminId = user._id;
    }

    const assignments = await db
      .collection<AssignmentDocument>("assignments")
      .find(filter)
      .sort({ itemId: 1, responsibility: 1, adminName: 1 })
      .toArray();

    return Response.json({
      assignments: assignments.map(serializeAssignment),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireSuperadmin();
    const body = await readJson(request);
    const itemId = readString(body.itemId, "Item", { max: 120 });
    const item = await findItem(itemId);
    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const responsibility = readOneOf<ResponsibilityType>(
      body.responsibility,
      RESPONSIBILITY_TYPES,
      "responsibility",
    );
    const adminId = readString(body.adminId, "Admin", { max: 64 });
    if (!ObjectId.isValid(adminId)) {
      throw new ApiError(400, "validation_error", "Invalid admin.");
    }

    const db = await getDb();
    const admin = await db
      .collection<UserDocument>("users")
      .findOne({ _id: new ObjectId(adminId) });

    if (!admin || (admin.role !== "admin" && admin.role !== "superadmin")) {
      throw new ApiError(
        400,
        "validation_error",
        "Choose an admin or the superadmin.",
      );
    }

    const assignment: AssignmentDocument = {
      _id: new ObjectId(),
      itemId: item.id,
      itemName: item.name,
      responsibility,
      adminId: admin._id,
      adminName: admin.name,
      adminEmail: admin.email,
      createdBy: actor._id,
      createdAt: new Date(),
    };

    try {
      await db
        .collection<AssignmentDocument>("assignments")
        .insertOne(assignment);
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new ApiError(
          409,
          "assignment_exists",
          "That person is already responsible for this area.",
        );
      }
      throw error;
    }

    return Response.json(
      { assignment: serializeAssignment(assignment) },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
