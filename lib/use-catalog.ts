"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/client-api";
import { allItems } from "@/lib/lab-data";
import type { Equipment, LabItem, Room } from "@/lib/types";

type CatalogResponse = { items: LabItem[] };
type CatalogState = { version: number; items: LabItem[] };

/**
 * Rooms and equipment as the lab currently has them. In demo mode (no database)
 * the built-in list is used. Call refresh() after an admin changes the list.
 */
export function useCatalog() {
  const { backendAvailable } = useAuth();
  const [state, setState] = useState<CatalogState | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!backendAvailable) {
      return;
    }

    let cancelled = false;
    const requested = version;

    apiFetch<CatalogResponse>("/api/items/catalog")
      .then((data) => {
        if (!cancelled) {
          setState({ version: requested, items: data.items });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ version: requested, items: allItems });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [backendAvailable, version]);

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  const items: LabItem[] | null = backendAvailable
    ? (state?.items ?? null)
    : allItems;

  const rooms = useMemo(
    () => (items ?? []).filter((item): item is Room => item.kind === "room"),
    [items],
  );
  const equipment = useMemo(
    () =>
      (items ?? []).filter(
        (item): item is Equipment => item.kind === "equipment",
      ),
    [items],
  );

  return {
    items: items ?? [],
    rooms,
    equipment,
    ready: items !== null,
    refresh,
  };
}
