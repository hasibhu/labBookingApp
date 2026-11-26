import type {
  Assignment,
  Booking,
  PublicUser,
  RequestThread,
  UsageEvent,
  UserStatus,
} from "@/lib/types";
import { USER_STATUSES } from "@/lib/request-types";
import type {
  AssignmentDocument,
  BookingDocument,
  ThreadDocument,
  UsageLogDocument,
  UserDocument,
} from "./db-types";

export function serializeUser(
  user: UserDocument,
  options: { includePhone?: boolean } = {},
): PublicUser {
  const localPart = user.email.split("@")[0] || user._id.toString();
  const fallbackStatus: UserStatus =
    user.role === "superadmin"
      ? "head_of_lab"
      : user.role === "admin"
        ? "lab_manager"
        : "phd";
  const status =
    user.status && USER_STATUSES.includes(user.status)
      ? user.status
      : fallbackStatus;

  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username ?? localPart,
    email: user.email,
    phone: options.includePhone === false ? undefined : (user.phone ?? ""),
    status,
    role: user.role,
    active: user.active !== false,
    passwordSet: Boolean(user.passwordHash),
    passwordResetAt: user.passwordResetAt?.toISOString(),
    passwordResetByName: user.passwordResetByName,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeBooking(booking: BookingDocument): Booking {
  const roomId =
    booking.roomId ??
    (booking.itemKind === "room" ? booking.itemId : "");
  const roomName =
    booking.roomName ??
    (booking.itemKind === "room" ? booking.itemName : "");
  const equipmentId =
    booking.equipmentId ??
    (booking.itemKind === "equipment" ? booking.itemId : "");
  const equipmentName =
    booking.equipmentName ??
    (booking.itemKind === "equipment" ? booking.itemName : "");

  return {
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    itemId: booking.itemId,
    itemName: booking.itemName,
    itemKind: booking.itemKind,
    roomId,
    roomName,
    equipmentId,
    equipmentName,
    date: booking.date,
    start: booking.start,
    end: booking.end,
    name: booking.name,
    email: booking.email,
    phone: booking.phone ?? "",
    experiment: booking.experiment,
    createdAt: booking.createdAt.toISOString(),
  };
}

export function serializeAssignment(
  assignment: AssignmentDocument,
): Assignment {
  return {
    id: assignment._id.toString(),
    itemId: assignment.itemId,
    itemName: assignment.itemName,
    responsibility: assignment.responsibility,
    adminId: assignment.adminId.toString(),
    adminName: assignment.adminName,
    adminEmail: assignment.adminEmail,
    createdAt: assignment.createdAt.toISOString(),
  };
}

export function serializeThread(thread: ThreadDocument): RequestThread {
  return {
    id: thread._id.toString(),
    type: thread.type,
    itemId: thread.itemId,
    itemName: thread.itemName,
    subject: thread.subject,
    status: thread.status,
    createdBy: {
      userId: thread.createdBy.userId.toString(),
      name: thread.createdBy.name,
      email: thread.createdBy.email,
    },
    assignees: thread.assignees.map((assignee) => ({
      userId: assignee.userId.toString(),
      name: assignee.name,
      email: assignee.email,
    })),
    messages: thread.messages.map((message) => ({
      id: message._id.toString(),
      senderId: message.senderId.toString(),
      senderName: message.senderName,
      senderRole: message.senderRole,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    })),
    createdAt: thread.createdAt.toISOString(),
    updatedAt: thread.updatedAt.toISOString(),
    expiresAt: thread.expiresAt.toISOString(),
  };
}

export function serializeUsage(log: UsageLogDocument): UsageEvent {
  return {
    id: log._id.toString(),
    type: log.type,
    itemId: log.itemId,
    itemName: log.itemName,
    actorId: log.actorId?.toString(),
    actorName: log.actorName,
    detail: log.detail,
    createdAt: log.createdAt.toISOString(),
  };
}
