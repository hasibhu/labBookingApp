import type { UserRole } from "@/lib/types";
import type { ThreadDocument } from "./db-types";

export function isAdminRole(role: UserRole): boolean {
  return role === "admin" || role === "superadmin";
}

export function canAccessThread(
  thread: ThreadDocument,
  userId: string,
  role: UserRole,
): boolean {
  if (role === "superadmin") {
    return true;
  }

  if (thread.createdBy.userId.toString() === userId) {
    return true;
  }

  return thread.assignees.some(
    (assignee) => assignee.userId.toString() === userId,
  );
}

export function canManageThread(
  thread: ThreadDocument,
  userId: string,
  role: UserRole,
): boolean {
  if (role === "superadmin") {
    return true;
  }

  return thread.assignees.some(
    (assignee) => assignee.userId.toString() === userId,
  );
}
