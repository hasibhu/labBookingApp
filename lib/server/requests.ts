import { ObjectId, type Db } from "mongodb";
import type { ResponsibilityType, UserRole } from "@/lib/types";
import type {
  AssignmentDocument,
  ThreadMessageDocument,
  UserDocument,
} from "./db-types";
import { ApiError } from "./errors";

export type ThreadParticipant = {
  userId: ObjectId;
  name: string;
  email: string;
};

export async function resolveAssignees(
  db: Db,
  itemId: string,
  responsibility: ResponsibilityType,
): Promise<ThreadParticipant[]> {
  const assignments = await db
    .collection<AssignmentDocument>("assignments")
    .find({ itemId, responsibility })
    .toArray();

  const participants = new Map<string, ThreadParticipant>();

  for (const assignment of assignments) {
    participants.set(assignment.adminId.toString(), {
      userId: assignment.adminId,
      name: assignment.adminName,
      email: assignment.adminEmail,
    });
  }

  if (participants.size === 0) {
    const superadmins = await db
      .collection<UserDocument>("users")
      .find({ role: "superadmin" })
      .toArray();

    for (const admin of superadmins) {
      participants.set(admin._id.toString(), {
        userId: admin._id,
        name: admin.name,
        email: admin.email,
      });
    }
  }

  if (participants.size === 0) {
    throw new ApiError(
      409,
      "no_responsible_admin",
      "No responsible admin is assigned yet, and no superadmin account exists. Ask the lab lead to finish setup.",
    );
  }

  return [...participants.values()];
}

export function createThreadMessage(input: {
  senderId: ObjectId;
  senderName: string;
  senderRole: UserRole;
  body: string;
  now: Date;
}): ThreadMessageDocument {
  return {
    _id: new ObjectId(),
    senderId: input.senderId,
    senderName: input.senderName,
    senderRole: input.senderRole,
    body: input.body,
    createdAt: input.now,
  };
}
