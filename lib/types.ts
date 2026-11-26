export type ItemKind = "room" | "equipment";

type ItemBase = {
  id: string;
  name: string;
  description: string;
  tags: string[];
  tip: string;
};

export type Room = ItemBase & {
  kind: "room";
  sysadmin: string;
};

export type Equipment = ItemBase & {
  kind: "equipment";
  location: string;
  /** Optional expert assigned by a superadmin. Contact details are managed by the expert. */
  expert?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  };
};

export type LabItem = Room | Equipment;

export type Booking = {
  id: string;
  /**
   * The item the booking was started from. Every booking also stores the
   * matching room and equipment, which are both reserved for the slot.
   */
  itemId: string;
  itemName: string;
  itemKind: ItemKind;
  roomId: string;
  roomName: string;
  equipmentId: string;
  equipmentName: string;
  /** Local date in YYYY-MM-DD format. */
  date: string;
  /** Local 24-hour time in HH:mm format. */
  start: string;
  /** Local 24-hour time in HH:mm format. */
  end: string;
  name: string;
  email: string;
  /** Only shown inside the booking area. */
  phone: string;
  experiment: string;
  createdAt: string;
  /** Set when the booking was stored by the backend. */
  userId?: string;
};

export type NewBooking = Omit<Booking, "id" | "createdAt" | "userId">;

export type BookingStatus = "ongoing" | "upcoming" | "past";

export type ProblemReport = {
  id: string;
  itemId: string;
  itemName: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
};

export type UserRole = "superadmin" | "admin" | "user";

export type UserStatus =
  | "head_of_lab"
  | "lab_manager"
  | "postdoc"
  | "phd"
  | "lab_rotation"
  | "internship"
  | "thesis_student";

export type PublicUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  /** Phone numbers are only rendered in the booking area. */
  phone?: string;
  status: UserStatus;
  role: UserRole;
  active: boolean;
  passwordSet: boolean;
  passwordResetAt?: string;
  passwordResetByName?: string;
  createdAt: string;
};

export type ResponsibilityType = "problem" | "software" | "password";

export type Assignment = {
  id: string;
  itemId: string;
  itemName: string;
  responsibility: ResponsibilityType;
  adminId: string;
  adminName: string;
  adminEmail: string;
  createdAt: string;
};

export type RequestStatus = "open" | "resolved";

export type RequestMessage = {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
};

export type RequestParticipant = {
  userId: string;
  name: string;
  email: string;
};

export type RequestThread = {
  id: string;
  type: ResponsibilityType;
  itemId: string;
  itemName: string;
  subject: string;
  status: RequestStatus;
  createdBy: RequestParticipant;
  assignees: RequestParticipant[];
  messages: RequestMessage[];
  createdAt: string;
  updatedAt: string;
  /** Threads and their messages expire 30 days after the last activity. */
  expiresAt: string;
};

export type UsageEventType =
  | "booking_created"
  | "booking_cancelled"
  | "location_changed"
  | "user_created"
  | "user_deleted"
  | "user_deactivated"
  | "user_activated"
  | "password_reset"
  | "password_set"
  | "profile_updated"
  | "password_changed"
  | "item_created"
  | "item_updated"
  | "item_deleted";

export type UsageEvent = {
  id: string;
  type: UsageEventType;
  itemId: string;
  itemName: string;
  actorId?: string;
  actorName: string;
  detail: string;
  createdAt: string;
};

export type EquipmentLocation = {
  itemId: string;
  location: string;
  updatedAt?: string;
  updatedByName?: string;
};

export type ItemScheduleEntry = {
  id: string;
  date: string;
  start: string;
  end: string;
  name: string;
};
