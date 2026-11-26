"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  Clock3,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import { Button, buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  formatDay,
  getDayTile,
  splitBookings,
  type BookingWithStatus,
} from "@/lib/booking-utils";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/client-api";
import type { Booking, BookingStatus } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const STATUS_LABEL: Record<BookingStatus, string> = {
  ongoing: "In progress",
  upcoming: "Upcoming",
  past: "Completed",
};

const STATUS_STYLES: Record<BookingStatus, string> = {
  ongoing: "border-free/15 bg-free-bg text-free",
  upcoming: "border-accent/15 bg-accent/10 text-accent",
  past: "border-line/70 bg-white/[0.03] text-faint",
};

const STATUS_DOT_STYLES: Record<BookingStatus, string> = {
  ongoing: "bg-free",
  upcoming: "bg-accent",
  past: "bg-faint",
};

export function CurrentBookings() {
  const { bookings, ready, mode, error, refresh, cancelBooking, showToast } =
    useBookings();
  const now = useNow();
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const groups = useMemo(() => {
    if (!now) {
      return { upcoming: [], past: [] };
    }
    return splitBookings(bookings, now);
  }, [bookings, now]);

  async function handleConfirmCancel() {
    if (!cancelTarget || cancelling) {
      return;
    }

    const name = `${cancelTarget.roomName} + ${cancelTarget.equipmentName}`;
    setCancelling(true);

    try {
      await cancelBooking(cancelTarget.id);
      setCancelTarget(null);
      showToast(`${name} cancelled.`);
    } catch (cancelError) {
      showToast(errorMessage(cancelError), "error");
    } finally {
      setCancelling(false);
    }
  }

  if (!ready || !now) {
    return <CurrentBookingsSkeleton />;
  }

  const errorBanner = error ? (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn/20 bg-warn-bg px-4 py-3">
      <p className="text-[13px] leading-5 text-warn">
        Could not load your bookings: {error}
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => void refresh()}
      >
        Retry
      </Button>
    </div>
  ) : null;

  const isEmpty = groups.upcoming.length === 0 && groups.past.length === 0;

  if (isEmpty) {
    return (
      <div>
        {errorBanner}
        <div className="rounded-3xl border border-dashed border-line/80 bg-surface/30 px-6 py-12 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line/70 bg-surface/60 text-accent">
            <CalendarPlus className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-fg">
            No bookings yet
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted">
            {mode === "server"
              ? "Reserve a room or a piece of equipment and it will show up here."
              : "Reserve a room or a piece of equipment and it will show up here. Demo bookings stay in this browser."}
          </p>
          <Link
            href="/book"
            className={buttonStyles("primary", "md", "mt-6")}
          >
            Make a booking
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {errorBanner}
      <section>
        <div className="mb-3 flex items-end justify-between gap-4">
          <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-fg">
            Upcoming
          </h2>
          <span className="pb-0.5 text-xs text-faint">
            {groups.upcoming.length}{" "}
            {groups.upcoming.length === 1 ? "booking" : "bookings"}
          </span>
        </div>

        {groups.upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line/80 bg-surface/30 p-5">
            <p className="text-sm font-medium text-fg">Nothing coming up</p>
            <p className="mt-1 text-sm leading-6 text-muted">
              All your bookings have finished. Reserve another slot whenever
              you need the lab.
            </p>
            <Link
              href="/book"
              className={buttonStyles("secondary", "sm", "mt-4")}
            >
              Make a booking
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.upcoming.map((entry) => (
              <BookingCard
                key={entry.booking.id}
                entry={entry}
                onCancel={setCancelTarget}
              />
            ))}
          </div>
        )}
      </section>

      {groups.past.length > 0 ? (
        <section>
          <div className="mb-3 flex items-end justify-between gap-4">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-fg">
              Past
            </h2>
            <span className="pb-0.5 text-xs text-faint">
              {groups.past.length}{" "}
              {groups.past.length === 1 ? "booking" : "bookings"}
            </span>
          </div>
          <div className="space-y-3">
            {groups.past.map((entry) => (
              <BookingCard key={entry.booking.id} entry={entry} />
            ))}
          </div>
        </section>
      ) : null}

      {cancelTarget ? (
        <Modal
          title="Cancel this booking?"
          description="The slot will be released for other lab users."
          onClose={() => setCancelTarget(null)}
        >
          <div className="rounded-xl border border-line/70 bg-surface/60 p-4">
            <p className="font-medium text-fg">{cancelTarget.roomName}</p>
            <p className="mt-0.5 text-sm text-mist">
              {cancelTarget.equipmentName}
            </p>
            <p className="mt-1 text-sm text-muted">
              {formatDay(cancelTarget.date)} &middot; {cancelTarget.start}{" "}
              &ndash; {cancelTarget.end}
            </p>
            <p className="mt-2 text-xs text-faint">
              Booked by {cancelTarget.name}
            </p>
          </div>

          <div className="mt-5 flex gap-3">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={cancelling}
              onClick={() => setCancelTarget(null)}
            >
              Keep booking
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              disabled={cancelling}
              onClick={() => void handleConfirmCancel()}
            >
              {cancelling ? "Cancelling…" : "Cancel booking"}
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function BookingCard({
  entry,
  onCancel,
}: {
  entry: BookingWithStatus;
  onCancel?: (booking: Booking) => void;
}) {
  const { booking, status } = entry;
  const tile = getDayTile(booking.date);
  const isPast = status === "past";

  return (
    <article
      className={cn(
        "rounded-2xl border border-line/90 p-5",
        isPast ? "bg-surface/45" : "bg-surface/75",
      )}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            "flex w-[58px] shrink-0 flex-col items-center rounded-xl border border-line/80 bg-canvas/55 px-2 py-2.5",
            isPast && "opacity-70",
          )}
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
            {tile.weekday}
          </span>
          <span className="mt-0.5 text-[20px] font-semibold leading-none tracking-[-0.02em] text-fg">
            {tile.day}
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            {tile.month}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-line/80 bg-white/[0.02] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
              Room + equipment
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em]",
                STATUS_STYLES[status],
              )}
            >
              <span
                className={cn(
                  "h-1 w-1 rounded-full",
                  STATUS_DOT_STYLES[status],
                )}
                aria-hidden="true"
              />
              {STATUS_LABEL[status]}
            </span>
          </div>

          <h3 className="mt-2 text-[17px] font-semibold leading-6 tracking-[-0.01em]">
            <Link
              href={`/book/${booking.roomId}`}
              className={cn(
                "transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-4 focus-visible:ring-offset-surface",
                isPast ? "text-mist" : "text-fg",
              )}
            >
              {booking.roomName}
            </Link>
          </h3>
          <p className="mt-0.5 text-[14px] leading-5 text-mist">
            with{" "}
            <Link
              href={`/book/${booking.equipmentId}`}
              className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            >
              {booking.equipmentName}
            </Link>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{formatDay(booking.date)}</span>
            <span className="text-faint">&middot;</span>
            <span>
              {booking.start} &ndash; {booking.end}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-line/60 pt-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
          Experiment
        </p>
        <p className="mt-1 text-sm leading-6 text-mist">
          {booking.experiment}
        </p>
        <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
            {booking.name}
          </span>
          <span className="text-faint" aria-hidden="true">
            &middot;
          </span>
          <span className="min-w-0 truncate">{booking.email}</span>
          {booking.phone ? (
            <>
              <span className="text-faint" aria-hidden="true">
                &middot;
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {booking.phone}
              </span>
            </>
          ) : null}
        </div>
      </div>

      {onCancel ? (
        <div className="mt-3.5 flex justify-end">
          <button
            type="button"
            onClick={() => onCancel(booking)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel booking
          </button>
        </div>
      ) : null}
    </article>
  );
}

function CurrentBookingsSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading bookings">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-6 w-28 animate-pulse rounded bg-surface-raised" />
        <div className="h-3 w-16 animate-pulse rounded bg-surface-raised" />
      </div>
      {[0, 1].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-line/80 bg-surface/50 p-5"
        >
          <div className="flex gap-4">
            <div className="h-[72px] w-[58px] shrink-0 rounded-xl bg-surface-raised" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3 w-32 rounded bg-surface-raised" />
              <div className="h-5 w-44 rounded bg-surface-raised" />
              <div className="h-3 w-40 rounded bg-surface-raised" />
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-line/60 pt-3.5">
            <div className="h-3 w-20 rounded bg-surface-raised" />
            <div className="h-4 w-56 max-w-full rounded bg-surface-raised" />
          </div>
        </div>
      ))}
    </div>
  );
}
