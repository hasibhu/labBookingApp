"use client";

import { useMemo } from "react";
import { toISODate, timeToMinutes } from "@/lib/booking-utils";
import { cn } from "@/lib/cn";
import { useItemAvailability } from "@/lib/use-item-availability";
import { useNow } from "@/lib/use-now";

export function AvailabilityBadge({ itemId }: { itemId: string }) {
  const now = useNow();
  const today = now ? toISODate(now) : "";
  const dates = useMemo(() => (today ? [today] : []), [today]);
  const { busyByDate, ready, error } = useItemAvailability(itemId, dates);
  const loading = !now || !ready;
  const active = useMemo(() => {
    if (!now) {
      return undefined;
    }

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    return (busyByDate[today] ?? []).find(
      (slot) =>
        timeToMinutes(slot.start) <= currentMinutes &&
        timeToMinutes(slot.end) > currentMinutes,
    );
  }, [busyByDate, now, today]);

  const label = loading
    ? "Checking availability"
    : error
      ? "Availability unavailable"
      : active
        ? `In use until ${active.end}`
        : "Free now";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium",
        loading
          ? "border-line/70 bg-surface-raised/70 text-muted"
          : error
            ? "border-warn/20 bg-warn-bg text-warn"
            : active
              ? "border-warn/15 bg-warn-bg text-warn"
              : "border-free/10 bg-free-bg text-free",
      )}
      title={
        active
          ? `Booked ${active.start}–${active.end}`
          : undefined
      }
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          loading
            ? "animate-pulse bg-faint"
            : error || active
              ? "bg-warn"
              : "bg-free",
        )}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
