"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useBookings } from "@/components/bookings-provider";
import { bookingInvolvesItem, timeToMinutes } from "@/lib/booking-utils";
import { apiFetch, errorMessage } from "@/lib/client-api";

export type BusySlot = {
  id?: string;
  start: string;
  end: string;
  roomId?: string;
  roomName?: string;
  equipmentId?: string;
  equipmentName?: string;
  bookedBy?: string;
};

type AvailabilityResponse = {
  bookings: BusySlot[];
};

type ServerAvailabilityState = {
  key: string;
  busy: Record<string, BusySlot[]>;
  error: string | null;
};

export function findBusyConflict(
  slots: BusySlot[],
  start: string,
  end: string,
): BusySlot | undefined {
  if (!start || !end) {
    return undefined;
  }

  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  if (endMinutes <= startMinutes) {
    return undefined;
  }

  return slots.find(
    (slot) =>
      timeToMinutes(slot.start) < endMinutes &&
      timeToMinutes(slot.end) > startMinutes,
  );
}

/**
 * Reads busy times for the visible days. Pass a room and its equipment to see
 * the combined busy times. Server mode fetches the cross-account schedule so
 * the client can warn before submitting; the API still re-checks the overlap
 * when the booking is created.
 */
export function useItemAvailability(
  itemIds: string | string[],
  dates: string[],
) {
  const { bookings, ready: bookingsReady, mode } = useBookings();
  const [state, setState] = useState<ServerAvailabilityState | null>(null);
  const [version, setVersion] = useState(0);
  const ids = useMemo(
    () => [...new Set(Array.isArray(itemIds) ? itemIds : [itemIds])].filter(Boolean),
    [itemIds],
  );
  const idsKey = ids.join(",");
  const datesKey = dates.join(",");
  const key = `${idsKey}|${datesKey}|${version}`;

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (mode !== "server" || !datesKey || !idsKey) {
      return;
    }

    let cancelled = false;
    const requestKey = key;
    const requestedDates = datesKey.split(",");

    Promise.all(
      requestedDates.map(async (date) => {
        const data = await apiFetch<AvailabilityResponse>(
          `/api/bookings/availability?itemIds=${encodeURIComponent(
            idsKey,
          )}&date=${encodeURIComponent(date)}`,
        );
        return [date, data.bookings] as const;
      }),
    )
      .then((entries) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            busy: Object.fromEntries(entries),
            error: null,
          });
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            busy: {},
            error: errorMessage(requestError),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [datesKey, idsKey, key, mode]);

  const current = state?.key === key ? state : null;

  const localBusy = useMemo(() => {
    const grouped: Record<string, BusySlot[]> = {};

    for (const booking of bookings) {
      if (!ids.some((id) => bookingInvolvesItem(booking, id))) {
        continue;
      }
      const list = grouped[booking.date] ?? [];
      list.push({
        id: booking.id,
        start: booking.start,
        end: booking.end,
        roomId: booking.roomId,
        roomName: booking.roomName,
        equipmentId: booking.equipmentId,
        equipmentName: booking.equipmentName,
        bookedBy: booking.name,
      });
      grouped[booking.date] = list;
    }

    return grouped;
  }, [bookings, ids]);

  return {
    busyByDate: mode === "server" ? (current?.busy ?? {}) : localBusy,
    ready:
      mode === "server"
        ? !datesKey || !idsKey || Boolean(current)
        : bookingsReady,
    error: mode === "server" ? (current?.error ?? null) : null,
    refresh,
  };
}
