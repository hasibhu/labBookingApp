import type {
  ResponsibilityType,
  UserRole,
  UserStatus,
  UsageEventType,
} from "./types";

export const RESPONSIBILITY_TYPES: ResponsibilityType[] = [
  "problem",
  "software",
  "password",
];

export const RESPONSIBILITY_LABELS: Record<ResponsibilityType, string> = {
  problem: "Reported problem",
  software: "Software installation",
  password: "Password request",
};

export const RESPONSIBILITY_HINTS: Record<ResponsibilityType, string> = {
  problem: "Broken or missing equipment, room issues and faults.",
  software: "Installation, updates and study software on lab machines.",
  password: "Account access, password resets and shared lab logins.",
};

export const RESPONSIBILITY_STYLES: Record<ResponsibilityType, string> = {
  problem: "border-danger/25 bg-danger-bg text-danger",
  software: "border-accent/20 bg-accent/10 text-accent",
  password: "border-warn/20 bg-warn-bg text-warn",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: "Superadmin",
  admin: "Admin",
  user: "Member",
};

export const USER_STATUSES: UserStatus[] = [
  "head_of_lab",
  "lab_manager",
  "postdoc",
  "phd",
  "lab_rotation",
  "internship",
  "thesis_student",
];

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  head_of_lab: "Head of the Lab",
  lab_manager: "Lab Manager",
  postdoc: "PostDoc",
  phd: "PhD",
  lab_rotation: "Lab Rotation",
  internship: "Internship",
  thesis_student: "Thesis Student",
};

export const USAGE_LABELS: Record<UsageEventType, string> = {
  booking_created: "Booking created",
  booking_cancelled: "Booking cancelled",
  location_changed: "Equipment moved",
  user_created: "Account created",
  user_deleted: "Account deleted",
  user_deactivated: "Account deactivated",
  user_activated: "Account activated",
  password_reset: "Password reset",
  password_set: "Password set",
  profile_updated: "Profile updated",
  password_changed: "Password changed",
  item_created: "Facility added",
  item_updated: "Facility updated",
  item_deleted: "Facility removed",
};

export const MESSAGE_RETENTION_DAYS = 30;
export const USAGE_RETENTION_DAYS = 90;
