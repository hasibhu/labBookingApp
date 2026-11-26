"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronDown, MapPin } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useBookings } from "@/components/bookings-provider";
import { useLocations } from "@/components/locations-provider";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field, selectClass } from "@/components/ui/field";
import { rooms } from "@/lib/lab-data";
import { Modal } from "@/components/ui/modal";
import { errorMessage } from "@/lib/client-api";
import type { Equipment } from "@/lib/types";

export function LocationDialog({
  item,
  onClose,
}: {
  item: Equipment;
  onClose: () => void;
}) {
  const { user, backendAvailable } = useAuth();
  const { getLocation, locations, updateLocation, mode } = useLocations();
  const { showToast } = useBookings();
  const current = getLocation(item);
  const entry = locations[item.id];
  const roomNames = rooms.map((room) => room.name);
  const [value, setValue] = useState(
    roomNames.includes(current) ? current : roomNames[0] ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!value.trim()) {
      setError("Enter a location.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await updateLocation(item, value);
      showToast(`${item.name} moved to ${value.trim()}.`);
      onClose();
    } catch (updateError) {
      setError(errorMessage(updateError));
      setSubmitting(false);
    }
  }

  if (backendAvailable && !user) {
    return (
      <Modal
        title="Sign in to move equipment"
        description="Any signed-in lab member can update where equipment is kept."
        onClose={onClose}
      >
        <div className="rounded-2xl border border-accent/15 bg-accent/[0.06] p-4">
          <p className="text-sm leading-6 text-mist">
            Sign in so the lab can see who moved the equipment and when. Location
            changes are kept in the usage log for 90 days.
          </p>
        </div>
        <div className="mt-5 flex gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Link
            href={`/login?next=${encodeURIComponent(`/book/${item.id}`)}`}
            className={buttonStyles("primary", "md", "flex-1")}
          >
            Sign in
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={`Move ${item.name}`}
      description="Use a short, recognisable location so the next person can find it."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="rounded-xl border border-line/70 bg-surface/60 p-4">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Current location
          </p>
          <p className="mt-1.5 font-medium text-fg">{current}</p>
          {entry?.updatedAt ? (
            <p className="mt-1 text-xs text-faint">
              Updated {new Date(entry.updatedAt).toLocaleString()}
              {entry.updatedByName ? ` by ${entry.updatedByName}` : ""}
            </p>
          ) : null}
        </div>

        <div className="mt-4">
          <Field label="New location" htmlFor="equipment-location" error={error ?? undefined}>
            <div className="relative">
              <select
                id="equipment-location"
                name="location"
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  setError(null);
                }}
                className={selectClass(Boolean(error))}
                aria-invalid={error ? true : undefined}
                autoFocus
              >
                {roomNames.map((roomName) => (
                  <option key={roomName} value={roomName}>
                    {roomName}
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

        <p className="mt-4 text-xs leading-5 text-faint">
          {mode === "server"
            ? "Any signed-in lab member can update equipment locations. Changes are logged for 90 days."
            : "Demo mode — this location stays on this device. Connect MongoDB to share it with the lab."}
        </p>

        <div className="mt-5 flex gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting ? "Saving…" : "Update location"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
