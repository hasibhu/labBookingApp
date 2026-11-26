"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown, KeyRound, Save, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useBookings } from "@/components/bookings-provider";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";
import { errorMessage } from "@/lib/client-api";
import { USER_STATUSES, USER_STATUS_LABELS } from "@/lib/request-types";
import type { UserStatus } from "@/lib/types";

const PHONE_PATTERN = /^[+0-9() .-]{6,40}$/;

export function ProfileForm() {
  const { user, updateProfile, changePassword } = useAuth();
  const { showToast } = useBookings();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [status, setStatus] = useState<UserStatus>(user?.status ?? "phd");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  if (!user) {
    return null;
  }

  async function handleProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);

    if (!name.trim()) {
      setProfileError("Enter your name.");
      return;
    }
    if (!PHONE_PATTERN.test(phone.trim())) {
      setProfileError("Enter a valid phone number.");
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim(), status });
      showToast("Profile updated.");
    } catch (error) {
      setProfileError(errorMessage(error));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError("Use at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password changed. Other sessions were signed out.");
    } catch (error) {
      setPasswordError(errorMessage(error));
    } finally {
      setPasswordSaving(false);
    }
  }

  const canChangePassword = user.passwordSet;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleProfile}
        noValidate
        className="rounded-2xl border border-line/80 bg-surface/55 p-4 sm:p-5"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <UserRound className="h-4 w-4 text-accent" aria-hidden="true" />
          Your profile
        </p>
        <p className="mt-1 text-xs leading-5 text-faint">
          Username and email are fixed. Ask a lab admin if they need to change.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Name" htmlFor="profile-name">
            <input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className={inputClass()}
            />
          </Field>

          <Field label="Phone number" htmlFor="profile-phone">
            <input
              id="profile-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              type="tel"
              autoComplete="tel"
              className={inputClass()}
            />
          </Field>

          <Field
            label="Status"
            htmlFor="profile-status"
            hint="Update this when your position in the lab changes."
          >
            <div className="relative">
              <select
                id="profile-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as UserStatus)}
                className={selectClass()}
              >
                {USER_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {USER_STATUS_LABELS[option]}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </Field>

          <div className="sm:col-span-2">
            <p className="text-xs text-faint">
              Username: <span className="text-mist">@{user.username}</span> ·
              Email: <span className="text-mist">{user.email}</span> · Role:{" "}
              <span className="text-mist">{user.role}</span>
            </p>
          </div>
        </div>

        {profileError ? (
          <p className="mt-3 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {profileError}
          </p>
        ) : null}

        <Button
          type="submit"
          className="mt-4 w-full sm:w-auto"
          disabled={profileSaving}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {profileSaving ? "Saving…" : "Save profile"}
        </Button>
      </form>

      <form
        onSubmit={handlePassword}
        noValidate
        className="rounded-2xl border border-line/80 bg-surface/55 p-4 sm:p-5"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
          Password
        </p>
        <p className="mt-1 text-xs leading-5 text-faint">
          {canChangePassword
            ? "Changing it signs you out of other devices."
            : "This account does not have a password yet. Sign out and sign in again to set one."}
        </p>

        <div className="mt-4 space-y-3">
          <Field label="Current password" htmlFor="profile-current-password">
            <input
              id="profile-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              disabled={!canChangePassword}
              className={inputClass()}
            />
          </Field>

          <Field
            label="New password"
            htmlFor="profile-new-password"
            hint="At least 8 characters."
          >
            <input
              id="profile-new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              disabled={!canChangePassword}
              className={inputClass()}
            />
          </Field>

          <Field label="Repeat new password" htmlFor="profile-confirm-password">
            <input
              id="profile-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={!canChangePassword}
              className={inputClass()}
            />
          </Field>
        </div>

        {passwordError ? (
          <p className="mt-3 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {passwordError}
          </p>
        ) : null}

        <Button
          type="submit"
          className="mt-4 w-full sm:w-auto"
          disabled={passwordSaving || !canChangePassword}
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {passwordSaving ? "Changing…" : "Change password"}
        </Button>
      </form>
    </div>
  );
}
