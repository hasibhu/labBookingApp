"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  Ban,
  CalendarPlus,
  CalendarX2,
  KeyRound,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format-time";
import { USAGE_LABELS } from "@/lib/request-types";
import type { UsageEvent, UsageEventType } from "@/lib/types";

const TYPE_ICONS: Record<UsageEventType, LucideIcon> = {
  booking_created: CalendarPlus,
  booking_cancelled: CalendarX2,
  location_changed: MapPin,
  user_created: UserPlus,
  user_deleted: UserX,
  user_deactivated: Ban,
  user_activated: UserCheck,
  password_reset: KeyRound,
  password_set: KeyRound,
  profile_updated: UserCheck,
  password_changed: KeyRound,
  item_created: Building2,
  item_updated: Pencil,
  item_deleted: Trash2,
};

const TYPE_STYLES: Record<UsageEventType, string> = {
  booking_created: "border-accent/20 bg-accent/10 text-accent",
  booking_cancelled: "border-danger/20 bg-danger-bg text-danger",
  location_changed: "border-warn/20 bg-warn-bg text-warn",
  user_created: "border-free/20 bg-free-bg text-free",
  user_deleted: "border-danger/20 bg-danger-bg text-danger",
  user_deactivated: "border-danger/20 bg-danger-bg text-danger",
  user_activated: "border-free/20 bg-free-bg text-free",
  password_reset: "border-warn/20 bg-warn-bg text-warn",
  password_set: "border-accent/20 bg-accent/10 text-accent",
  profile_updated: "border-free/20 bg-free-bg text-free",
  password_changed: "border-accent/20 bg-accent/10 text-accent",
  item_created: "border-free/20 bg-free-bg text-free",
  item_updated: "border-warn/20 bg-warn-bg text-warn",
  item_deleted: "border-danger/20 bg-danger-bg text-danger",
};

export function UsagePanel() {
  const [usage, setUsage] = useState<UsageEvent[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiFetch<{ usage: UsageEvent[] }>("/api/admin/usage")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setUsage(data.usage);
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

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">
            Recent activity
          </h2>
          <p className="mt-0.5 text-xs text-faint">
            Bookings, equipment moves, account changes and password resets from
            the last 90 days.
          </p>
        </div>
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
        <p className="mb-3 rounded-xl border border-warn/20 bg-warn-bg px-4 py-3 text-[13px] text-warn">
          {error}
        </p>
      ) : null}

      {!ready ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-2xl border border-line/60 bg-surface/50"
            />
          ))}
        </div>
      ) : usage.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line/80 bg-surface/30 p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-line/70 bg-surface/60 text-muted">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-medium text-fg">No activity yet</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            New bookings, cancellations and equipment moves will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {usage.map((event) => {
            const Icon = TYPE_ICONS[event.type];

            return (
              <article
                key={event.id}
                className="rounded-2xl border border-line/80 bg-surface/55 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                        TYPE_STYLES[event.type],
                      )}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {USAGE_LABELS[event.type]}
                    </span>
                    <p className="mt-1.5 truncate text-sm font-medium text-fg">
                      {event.itemName}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-5 text-muted">
                      {event.detail}
                    </p>
                    <p className="mt-1 text-[11px] text-faint">
                      {event.actorName} · {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="mt-4 rounded-xl border border-line/70 bg-surface/40 px-4 py-3 text-xs leading-5 text-faint">
        Usage records are automatically removed by MongoDB 90 days after they
        are written. Message threads follow a separate 30-day rule.
      </p>
    </div>
  );
}
