"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/client-api";
import type { Equipment, EquipmentLocation } from "@/lib/types";
import { useHydrated } from "@/lib/use-hydrated";

const STORAGE_KEY = "labapp:locations:v1";

type LocationsContextValue = {
  locations: Record<string, EquipmentLocation>;
  /** Where the current location data comes from. */
  mode: "server" | "local";
  ready: boolean;
  getLocation: (item: Equipment) => string;
  updateLocation: (
    item: Equipment,
    location: string,
  ) => Promise<EquipmentLocation>;
};

const LocationsContext = createContext<LocationsContextValue | null>(null);

function isLocationEntry(value: unknown): value is EquipmentLocation {
  if (!value || typeof value !== "object") {
    return false;
  }

  const entry = value as Record<string, unknown>;
  return (
    typeof entry.itemId === "string" &&
    typeof entry.location === "string" &&
    (entry.updatedAt === undefined || typeof entry.updatedAt === "string") &&
    (entry.updatedByName === undefined ||
      typeof entry.updatedByName === "string")
  );
}

function readLocalLocations(): Record<string, EquipmentLocation> {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const entries = Object.values(parsed).filter(isLocationEntry);
    return Object.fromEntries(entries.map((entry) => [entry.itemId, entry]));
  } catch {
    return {};
  }
}

function persistLocalLocations(
  locations: Record<string, EquipmentLocation>,
): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
  } catch {
    // Storage can be unavailable in private browsing or when the quota is full.
  }
}

export function LocationsProvider({ children }: { children: ReactNode }) {
  const { user, backendAvailable } = useAuth();
  const hydrated = useHydrated();
  const [localLocations, setLocalLocations] = useState<
    Record<string, EquipmentLocation>
  >(() => readLocalLocations());
  const [serverLocations, setServerLocations] = useState<
    Record<string, EquipmentLocation> | null
  >(null);

  useEffect(() => {
    if (!backendAvailable) {
      return;
    }

    let cancelled = false;

    apiFetch<{ locations: EquipmentLocation[] }>("/api/items/locations")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setServerLocations(
          Object.fromEntries(
            data.locations.map((entry) => [entry.itemId, entry]),
          ),
        );
      })
      .catch(() => {
        // A configured backend may still be unreachable; keep the static
        // catalog locations until the next successful request.
      });

    return () => {
      cancelled = true;
    };
  }, [backendAvailable]);

  const mode: "server" | "local" = backendAvailable ? "server" : "local";
  const locations = useMemo(
    () =>
      hydrated
        ? backendAvailable
          ? (serverLocations ?? {})
          : localLocations
        : {},
    [backendAvailable, hydrated, localLocations, serverLocations],
  );

  const ready = !backendAvailable || serverLocations !== null;

  const getLocation = useCallback(
    (item: Equipment) => locations[item.id]?.location ?? item.location,
    [locations],
  );

  const updateLocation = useCallback(
    async (item: Equipment, location: string) => {
      const trimmed = location.trim();
      if (!trimmed) {
        throw new Error("Enter a location.");
      }

      if (backendAvailable && !user) {
        throw new Error("Sign in to change equipment locations.");
      }

      if (backendAvailable) {
        const data = await apiFetch<{ location: EquipmentLocation }>(
          `/api/items/${item.id}/location`,
          {
            method: "PATCH",
            body: JSON.stringify({ location: trimmed }),
          },
        );

        setServerLocations((previous) => ({
          ...(previous ?? {}),
          [item.id]: data.location,
        }));
        return data.location;
      }

      const entry: EquipmentLocation = {
        itemId: item.id,
        location: trimmed,
        updatedAt: new Date().toISOString(),
        updatedByName: "This device",
      };

      setLocalLocations((previous) => {
        const next = { ...previous, [item.id]: entry };
        persistLocalLocations(next);
        return next;
      });
      return entry;
    },
    [backendAvailable, user],
  );

  const value = useMemo<LocationsContextValue>(
    () => ({ locations, mode, ready, getLocation, updateLocation }),
    [locations, mode, ready, getLocation, updateLocation],
  );

  return (
    <LocationsContext.Provider value={value}>
      {children}
    </LocationsContext.Provider>
  );
}

export function useLocations(): LocationsContextValue {
  const context = useContext(LocationsContext);

  if (!context) {
    throw new Error("useLocations must be used within a LocationsProvider");
  }

  return context;
}
