"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ChevronDown,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRoundCog,
} from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import { Button } from "@/components/ui/button";
import { Field, selectClass } from "@/components/ui/field";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { equipment, rooms } from "@/lib/lab-data";
import {
  RESPONSIBILITY_HINTS,
  RESPONSIBILITY_LABELS,
  RESPONSIBILITY_STYLES,
} from "@/lib/request-types";
import type {
  Assignment,
  PublicUser,
  ResponsibilityType,
} from "@/lib/types";

export function AssignmentsPanel() {
  const { showToast } = useBookings();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [itemId, setItemId] = useState("");
  const [responsibility, setResponsibility] =
    useState<ResponsibilityType>("problem");
  const [adminId, setAdminId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const admins = useMemo(
    () =>
      users.filter(
        (user) => user.role === "admin" || user.role === "superadmin",
      ),
    [users],
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch<{ assignments: Assignment[] }>("/api/assignments"),
      apiFetch<{ users: PublicUser[] }>("/api/admin/users"),
    ])
      .then(([assignmentData, userData]) => {
        if (cancelled) {
          return;
        }
        setAssignments(assignmentData.assignments);
        setUsers(userData.users);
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!itemId) {
      setFormError("Choose a room or piece of equipment.");
      return;
    }
    if (!adminId) {
      setFormError("Choose the person who should be responsible.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const data = await apiFetch<{ assignment: Assignment }>(
        "/api/assignments",
        {
          method: "POST",
          body: JSON.stringify({ itemId, responsibility, adminId }),
        },
      );
      setAssignments((previous) => [...previous, data.assignment]);
      setAdminId("");
      showToast("Responsibility assigned.");
    } catch (requestError) {
      setFormError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await apiFetch<{ ok: boolean }>(`/api/assignments/${id}`, {
        method: "DELETE",
      });
      setAssignments((previous) =>
        previous.filter((assignment) => assignment.id !== id),
      );
      setConfirmId(null);
      showToast("Assignment removed.");
    } catch (requestError) {
      showToast(errorMessage(requestError), "error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-line/80 bg-surface/55 p-4 sm:p-5"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <UserRoundCog className="h-4 w-4 text-accent" aria-hidden="true" />
          Assign a responsibility
        </p>
        <p className="mt-1 text-xs leading-5 text-faint">
          Requests for this item and type go to the chosen admin. With nobody
          assigned, requests fall back to the superadmin.
        </p>

        <div className="mt-4 space-y-3">
          <Field label="Room or equipment" htmlFor="assignment-item">
            <div className="relative">
              <select
                id="assignment-item"
                value={itemId}
                onChange={(event) => {
                  setItemId(event.target.value);
                  setFormError(null);
                }}
                className={cn(selectClass(), !itemId && "text-muted")}
              >
                <option value="" disabled>
                  Choose an item
                </option>
                <optgroup label="Rooms">
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Equipment">
                  {equipment.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Responsibility" htmlFor="assignment-type">
              <div className="relative">
                <select
                  id="assignment-type"
                  value={responsibility}
                  onChange={(event) => {
                    setResponsibility(
                      event.target.value as ResponsibilityType,
                    );
                    setFormError(null);
                  }}
                  className={selectClass()}
                >
                  {(
                    Object.keys(
                      RESPONSIBILITY_LABELS,
                    ) as ResponsibilityType[]
                  ).map((option) => (
                    <option key={option} value={option}>
                      {RESPONSIBILITY_LABELS[option]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>
            </Field>

            <Field label="Responsible admin" htmlFor="assignment-admin">
              <div className="relative">
                <select
                  id="assignment-admin"
                  value={adminId}
                  onChange={(event) => {
                    setAdminId(event.target.value);
                    setFormError(null);
                  }}
                  className={cn(selectClass(), !adminId && "text-muted")}
                >
                  <option value="" disabled>
                    Choose a person
                  </option>
                  {admins.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.name} ({admin.email})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>
            </Field>
          </div>
        </div>

        <p className="mt-3 text-xs leading-5 text-faint">
          {RESPONSIBILITY_HINTS[responsibility]}
        </p>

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
          {submitting ? "Assigning…" : "Assign responsibility"}
        </Button>
      </form>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">
            Current assignments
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
                className="h-20 animate-pulse rounded-2xl border border-line/60 bg-surface/50"
              />
            ))}
          </div>
        ) : assignments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line/80 bg-surface/30 p-6 text-center">
            <p className="text-sm font-medium text-fg">No assignments yet</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              Requests currently go to the superadmin. Add the people who know
              each room or device best.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {assignments.map((assignment) => (
              <div
                key={assignment.id}
                className="rounded-2xl border border-line/80 bg-surface/60 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                          RESPONSIBILITY_STYLES[assignment.responsibility],
                        )}
                      >
                        {RESPONSIBILITY_LABELS[assignment.responsibility]}
                      </span>
                      <span className="text-xs text-faint">
                        {assignment.itemName}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-fg">
                      {assignment.adminName}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {assignment.adminEmail}
                    </p>
                  </div>

                  {confirmId === assignment.id ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmId(null)}
                        disabled={deletingId === assignment.id}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => void handleDelete(assignment.id)}
                        disabled={deletingId === assignment.id}
                      >
                        {deletingId === assignment.id ? "Removing…" : "Remove"}
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(assignment.id)}
                      aria-label={`Remove ${assignment.adminName} from ${assignment.itemName}`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-xl border border-accent/15 bg-accent/[0.06] px-4 py-3 text-xs leading-5 text-mist">
        <ShieldCheck
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
          aria-hidden="true"
        />
        Superadmins can see every assignment. Admins see only the items they are
        responsible for. Every signed-in member can update equipment locations.
      </p>
    </div>
  );
}
