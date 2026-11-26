"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  ChevronDown,
  KeyRound,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useBookings } from "@/components/bookings-provider";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format-time";
import {
  ROLE_LABELS,
  USER_STATUSES,
  USER_STATUS_LABELS,
} from "@/lib/request-types";
import type { PublicUser, UserRole, UserStatus } from "@/lib/types";

const ROLE_STYLES: Record<UserRole, string> = {
  superadmin: "border-accent/20 bg-accent/10 text-accent",
  admin: "border-warn/20 bg-warn-bg text-warn",
  user: "border-line/70 bg-white/[0.03] text-muted",
};

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9() .-]{6,40}$/;

type PendingAction =
  | { kind: "reset"; account: PublicUser }
  | { kind: "deactivate"; account: PublicUser }
  | { kind: "activate"; account: PublicUser }
  | { kind: "delete"; account: PublicUser };

type FormErrors = Partial<
  Record<"name" | "username" | "email" | "phone", string>
>;

export function UsersPanel() {
  const { user: me } = useAuth();
  const { showToast } = useBookings();
  const isSuperadmin = me?.role === "superadmin";

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState("");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<UserStatus>("phd");
  const [role, setRole] = useState<UserRole>("user");
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pending, setPending] = useState<PendingAction | null>(null);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<{ users: PublicUser[] }>("/api/admin/users")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setUsers(data.users);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(errorMessage(requestError));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [version]);

  function refresh() {
    setReady(false);
    setVersion((current) => current + 1);
  }

  const visibleUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return users;
    }
    return users.filter(
      (account) =>
        account.name.toLowerCase().includes(needle) ||
        account.username.toLowerCase().includes(needle) ||
        account.email.toLowerCase().includes(needle),
    );
  }, [query, users]);

  function canManage(account: PublicUser): boolean {
    if (!me || account.id === me.id) {
      return false;
    }
    if (isSuperadmin) {
      return true;
    }
    return account.role === "user";
  }

  function validateForm(): FormErrors {
    const next: FormErrors = {};
    if (!name.trim()) {
      next.name = "Enter the person's name.";
    }
    if (!USERNAME_PATTERN.test(username.trim().toLowerCase())) {
      next.username =
        "Use 3-32 letters, numbers, dots, dashes or underscores.";
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!PHONE_PATTERN.test(phone.trim())) {
      next.phone = "Enter a valid phone number.";
    }
    return next;
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validateForm();
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ user: PublicUser }>("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim(),
          phone: phone.trim(),
          status,
          role,
        }),
      });
      setUsers((previous) => [...previous, data.user]);
      setName("");
      setUsername("");
      setEmail("");
      setPhone("");
      setStatus("phd");
      setRole("user");
      showToast(
        `${data.user.name} added. They choose a password at first sign-in.`,
      );
    } catch (requestError) {
      setFormError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  function replaceUser(updated: PublicUser) {
    setUsers((previous) =>
      previous.map((account) =>
        account.id === updated.id ? updated : account,
      ),
    );
  }

  async function handleConfirm() {
    if (!pending || acting) {
      return;
    }

    setActing(true);
    setActionError(null);
    const { account } = pending;

    try {
      if (pending.kind === "reset") {
        const data = await apiFetch<{ user: PublicUser }>(
          `/api/admin/users/${account.id}/reset-password`,
          { method: "POST" },
        );
        replaceUser(data.user);
        showToast(`Password cleared for ${account.name}.`);
      } else if (pending.kind === "delete") {
        await apiFetch<{ ok: boolean }>(`/api/admin/users/${account.id}`, {
          method: "DELETE",
        });
        setUsers((previous) =>
          previous.filter((entry) => entry.id !== account.id),
        );
        showToast(`${account.name} was removed.`);
      } else {
        const active = pending.kind === "activate";
        const data = await apiFetch<{ user: PublicUser }>(
          `/api/admin/users/${account.id}`,
          {
            method: "PATCH",
            body: JSON.stringify({ active }),
          },
        );
        replaceUser(data.user);
        showToast(
          active
            ? `${account.name} can sign in again.`
            : `${account.name} was deactivated.`,
        );
      }
      setPending(null);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setActing(false);
    }
  }

  const confirmCopy = pending
    ? CONFIRM_COPY[pending.kind]
    : null;

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCreate}
        noValidate
        className="rounded-2xl border border-line/80 bg-surface/55 p-4 sm:p-5"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <UserPlus className="h-4 w-4 text-accent" aria-hidden="true" />
          Add a person
        </p>
        <p className="mt-1 text-xs leading-5 text-faint">
          Give them the username. They choose their own password the first time
          they sign in.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Name" htmlFor="new-user-name" error={formErrors.name}>
            <input
              id="new-user-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Full name"
              autoComplete="off"
              className={inputClass(Boolean(formErrors.name))}
            />
          </Field>

          <Field
            label="Username"
            htmlFor="new-user-username"
            error={formErrors.username}
          >
            <input
              id="new-user-username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="e.g. mara.klein"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={inputClass(Boolean(formErrors.username))}
            />
          </Field>

          <Field label="Email" htmlFor="new-user-email" error={formErrors.email}>
            <input
              id="new-user-email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@university.edu"
              type="email"
              autoComplete="off"
              className={inputClass(Boolean(formErrors.email))}
            />
          </Field>

          <Field
            label="Phone number"
            htmlFor="new-user-phone"
            error={formErrors.phone}
            hint="Shown only in the booking details."
          >
            <input
              id="new-user-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+49 30 555 0100"
              type="tel"
              autoComplete="off"
              className={inputClass(Boolean(formErrors.phone))}
            />
          </Field>

          <Field label="Status" htmlFor="new-user-status">
            <div className="relative">
              <select
                id="new-user-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as UserStatus)
                }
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

          {isSuperadmin ? (
            <Field label="Role" htmlFor="new-user-role">
              <div className="relative">
                <select
                  id="new-user-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as UserRole)}
                  className={selectClass()}
                >
                  <option value="user">{ROLE_LABELS.user}</option>
                  <option value="admin">{ROLE_LABELS.admin}</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>
            </Field>
          ) : null}
        </div>

        {formError ? (
          <p className="mt-3 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          className="mt-4 w-full sm:w-auto"
          disabled={submitting}
        >
          {submitting ? "Adding…" : "Add person"}
        </Button>
      </form>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">
            People
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={refresh}
            disabled={!ready}
          >
            <RefreshCw
              className={cn("h-4 w-4", !ready && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        </div>

        <label className="relative mb-3 block">
          <span className="sr-only">Search people</span>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, username or email"
            className={cn(inputClass(), "h-11 pl-10 text-sm")}
          />
        </label>

        {error ? (
          <p className="rounded-xl border border-warn/20 bg-warn-bg px-4 py-3 text-[13px] text-warn">
            {error}
          </p>
        ) : null}

        {!ready ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-2xl border border-line/60 bg-surface/50"
              />
            ))}
          </div>
        ) : visibleUsers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line/80 bg-surface/30 p-5 text-center text-sm text-muted">
            {users.length === 0
              ? "No accounts yet. Add the first person above."
              : "No one matches that search."}
          </p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line/80 bg-surface/55 divide-y divide-line/60">
            {visibleUsers.map((account) => (
              <PersonRow
                key={account.id}
                account={account}
                isMe={account.id === me?.id}
                manageable={canManage(account)}
                onAction={(kind) => {
                  setActionError(null);
                  setPending({ kind, account });
                }}
              />
            ))}
          </div>
        )}
      </div>

      {pending && confirmCopy ? (
        <Modal
          title={confirmCopy.title}
          description={confirmCopy.description}
          onClose={() => {
            if (!acting) {
              setPending(null);
            }
          }}
        >
          <div className="rounded-xl border border-line/70 bg-surface/60 p-4">
            <p className="font-medium text-fg">{pending.account.name}</p>
            <p className="mt-0.5 text-sm text-muted">
              @{pending.account.username} · {ROLE_LABELS[pending.account.role]}
            </p>
          </div>

          {actionError ? (
            <p className="mt-4 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
              {actionError}
            </p>
          ) : null}

          <div className="mt-5 flex gap-3">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={acting}
              onClick={() => setPending(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={pending.kind === "activate" ? "primary" : "danger"}
              className="flex-1"
              disabled={acting}
              onClick={() => void handleConfirm()}
            >
              {acting ? "Working…" : confirmCopy.confirmLabel}
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

const CONFIRM_COPY: Record<
  PendingAction["kind"],
  { title: string; description: string; confirmLabel: string }
> = {
  reset: {
    title: "Reset password?",
    description:
      "This clears the current password and signs them out everywhere. They choose a new password the next time they sign in with their username.",
    confirmLabel: "Reset password",
  },
  deactivate: {
    title: "Deactivate account?",
    description:
      "They cannot sign in or send requests until the account is reactivated. Existing bookings stay in place.",
    confirmLabel: "Deactivate",
  },
  activate: {
    title: "Reactivate account?",
    description: "They can sign in again with their existing password.",
    confirmLabel: "Reactivate",
  },
  delete: {
    title: "Delete account?",
    description:
      "The account is removed permanently and the person can no longer sign in. Their bookings remain in the usage log.",
    confirmLabel: "Delete account",
  },
};

function PersonRow({
  account,
  isMe,
  manageable,
  onAction,
}: {
  account: PublicUser;
  isMe: boolean;
  manageable: boolean;
  onAction: (kind: PendingAction["kind"]) => void;
}) {
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-fg">
            <span className="truncate">{account.name}</span>
            {isMe ? (
              <span className="text-[11px] font-normal text-faint">(you)</span>
            ) : null}
          </p>
          <p className="truncate text-xs text-muted">
            @{account.username} · {account.email}
          </p>
          <p className="mt-0.5 text-[11px] text-faint">
            {USER_STATUS_LABELS[account.status]} · Joined{" "}
            {formatDate(account.createdAt)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
              ROLE_STYLES[account.role],
            )}
          >
            {ROLE_LABELS[account.role]}
          </span>
          {!account.active ? (
            <span className="rounded-full border border-danger/20 bg-danger-bg px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-danger">
              Deactivated
            </span>
          ) : null}
        </div>
      </div>

      <p className="mt-2 text-[11px] text-faint">
        {account.passwordSet
          ? "Password set"
          : "No password yet — set at first sign-in"}
        {account.passwordResetAt ? (
          <>
            {" "}
            · Last reset by {account.passwordResetByName ?? "an admin"} on{" "}
            {formatDateTime(account.passwordResetAt)}
          </>
        ) : null}
      </p>

      {manageable ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {account.passwordSet ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAction("reset")}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Reset password
            </Button>
          ) : null}
          {account.active ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAction("deactivate")}
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              Deactivate
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAction("activate")}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Reactivate
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onAction("delete")}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
        </div>
      ) : isMe ? null : (
        <p className="mt-3 text-[11px] text-faint">
          Only the superadmin can change this account.
        </p>
      )}
    </div>
  );
}
