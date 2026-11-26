"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 30_000;
const SERVER_SNAPSHOT = 0;

function subscribe(callback: () => void): () => void {
  const interval = window.setInterval(callback, 10_000);
  return () => window.clearInterval(interval);
}

function getSnapshot(): number {
  return Math.floor(Date.now() / TICK_MS) * TICK_MS;
}

function getServerSnapshot(): number {
  return SERVER_SNAPSHOT;
}

/**
 * A shared clock that updates a few times a minute. Returns null while
 * server rendering so date-dependent UI can render a stable skeleton.
 */
export function useNow(): Date | null {
  const timestamp = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return timestamp === SERVER_SNAPSHOT ? null : new Date(timestamp);
}
