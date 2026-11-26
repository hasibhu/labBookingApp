"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/client-api";

export type MessageSummary = {
  kind: "unsolved" | "new_replies";
  count: number;
};

type SummaryState = MessageSummary & { userId: string };

const REFRESH_INTERVAL_MS = 60_000;

/**
 * Number shown on the Messages tab. Refreshes on every page change and once a
 * minute. Returns null when nobody is signed in or the backend is not set up.
 */
export function useMessageSummary(): MessageSummary | null {
  const { user, backendAvailable } = useAuth();
  const pathname = usePathname();
  const [state, setState] = useState<SummaryState | null>(null);
  const userId = user?.id ?? null;
  const enabled = Boolean(userId) && backendAvailable;

  useEffect(() => {
    if (!enabled || !userId) {
      return;
    }

    let cancelled = false;
    const currentUserId: string = userId;

    const load = () => {
      apiFetch<MessageSummary>("/api/requests/summary")
        .then((data) => {
          if (!cancelled) {
            setState({ userId: currentUserId, kind: data.kind, count: data.count });
          }
        })
        .catch(() => {});
    };

    load();
    const timer = setInterval(load, REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, userId, pathname]);

  if (!enabled || !state || state.userId !== userId) {
    return null;
  }

  return { kind: state.kind, count: state.count };
}
