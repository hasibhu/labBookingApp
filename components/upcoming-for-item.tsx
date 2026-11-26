"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import {
  formatDay,
  getUpcomingBookingsForItem,
  parseISODate,
} from "@/lib/booking-utils";
import { apiFetch } from "@/lib/client-api";
import type { ItemScheduleEntry } from "@/lib/types";
import { useNow } from "@/lib/use-now";

function scheduledEnd(entry: ItemScheduleEntry): Date {
  const date = parseISODate(entry.date);
  const [hours, minutes] = entry.end.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function UpcomingForItem({ itemId }: { itemId: string }) {
  const { bookings, ready, mode } = useBookings();
  const now = useNow();
  const [serverState, setServerState] = useState<{
    itemId: string;
    entries: ItemScheduleEntry[];
  } | null>(null);

  useEffect(() => {
    if (mode !== "server") {
      return;
    }

    let cancelled = false;

    apiFetch<{ bookings: ItemScheduleEntry[] }>(
      `/api/items/${itemId}/schedule`,
    )
      .then((data) => {
        if (!cancelled) {
          setServerState({ itemId, entries: data.bookings });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerState({ itemId, entries: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [itemId, mode]);

  const serverEntries =
    mode === "server" && serverState?.itemId === itemId
      ? serverState.entries
      : null;

  const upcoming = useMemo<ItemScheduleEntry[]>(() => {
    if (!ready || !now) {
      return [];
    }

    if (mode === "local") {
      return getUpcomingBookingsForItem(bookings, itemId, now).map(
        (booking) => ({
          id: booking.id,
          date: booking.date,
          start: booking.start,
          end: booking.end,
          name: booking.name,
        }),
      );
    }

    return (serverEntries ?? []).filter(
      (entry) => scheduledEnd(entry).getTime() > now.getTime(),
    );
  }, [bookings, itemId, mode, now, ready, serverEntries]);

  if (!ready || !now || (mode === "server" && serverEntries === null)) {
    return null;
  }

  if (upcoming.length === 0) {
    return null;
  }

  const shown = upcoming.slice(0, 3);

  return (
    <section className="mt-9 border-t border-line/60 pt-8">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">
          Next reservations
        </h2>
        <span className="pb-0.5 text-xs text-faint">
          {upcoming.length} upcoming
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line/80 bg-surface/55 divide-y divide-line/60">
        {shown.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center justify-between gap-4 px-4 py-3.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line/70 bg-canvas/50 text-muted">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-fg">
                  {formatDay(entry.date)}
                </p>
                <p className="text-xs text-muted">
                  {entry.start} &ndash; {entry.end}
                </p>
              </div>
            </div>
            <span className="max-w-[35%] truncate text-xs text-faint">
              {entry.name}
            </span>
          </div>
        ))}
      </div>

      {upcoming.length > shown.length ? (
        <p className="mt-2.5 text-xs text-faint">
          +{upcoming.length - shown.length} more in Current booking.
        </p>
      ) : null}
    </section>
  );
}
