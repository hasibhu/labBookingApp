import type { ObjectId } from "mongodb";
import type {
  ItemKind,
  ResponsibilityType,
  RequestStatus,
  UsageEventType,
  UserRole,
  UserStatus,
} from "@/lib/types";

export type UserDocument = {
  _id: ObjectId;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  status?: UserStatus;
  /** Null until the user chooses their first password or an admin resets it. */
  passwordHash: string | null;
  role: UserRole;
  active?: boolean;
  /** Incremented on password reset so older sign-ins stop working. */
  sessionVersion?: number;
  passwordSetAt?: Date;
  passwordResetAt?: Date;
  passwordResetBy?: ObjectId;
  passwordResetByName?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AssignmentDocument = {
  _id: ObjectId;
  itemId: string;
  itemName: string;
  responsibility: ResponsibilityType;
  adminId: ObjectId;
  adminName: string;
  adminEmail: string;
  createdBy: ObjectId;
  createdAt: Date;
};

export type ThreadMessageDocument = {
  _id: ObjectId;
  senderId: ObjectId;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: Date;
};

export type ThreadDocument = {
  _id: ObjectId;
  type: ResponsibilityType;
  itemId: string;
  itemName: string;
  subject: string;
  status: RequestStatus;
  createdBy: {
    userId: ObjectId;
    name: string;
    email: string;
  };
  assignees: Array<{
    userId: ObjectId;
    name: string;
    email: string;
  }>;
  messages: ThreadMessageDocument[];
  /** When each user last opened the thread, keyed by user id. */
  reads?: Record<string, Date>;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
};

export type BookingDocument = {
  _id: ObjectId;
  userId: ObjectId;
  /** The item the booking was started from; retained for item links. */
  itemId: string;
  itemName: string;
  itemKind: ItemKind;
  roomId: string;
  roomName: string;
  equipmentId: string;
  equipmentName: string;
  date: string;
  start: string;
  end: string;
  name: string;
  email: string;
  phone?: string;
  experiment: string;
  createdAt: Date;
  expiresAt: Date;
};

/** A room or piece of equipment. `_id` is the stable URL/reference id. */
export type ItemDocument = {
  _id: string;
  kind: ItemKind;
  name: string;
  description: string;
  tags: string[];
  tip: string;
  sysadmin?: string;
  location?: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  updatedBy?: ObjectId;
  updatedByName?: string;
};

export type EquipmentLocationDocument = {
  _id: string;
  location: string;
  updatedAt: Date;
  updatedBy: ObjectId;
  updatedByName: string;
};

export type UsageLogDocument = {
  _id: ObjectId;
  type: UsageEventType;
  itemId: string;
  itemName: string;
  actorId?: ObjectId;
  actorName: string;
  detail: string;
  createdAt: Date;
  expiresAt: Date;
};
