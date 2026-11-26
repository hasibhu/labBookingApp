"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth-provider";
import { apiFetch, errorMessage } from "@/lib/client-api";
import {
  cancelBooking as cancelBookingInStore,
  getBookingsServerSnapshot,
  getBookingsSnapshot,
  persistBookings,
  subscribeToBookings,
} from "@/lib/bookings-store";
import { useHydrated } from "@/lib/use-hydrated";
import type { Booking, NewBooking } from "@/lib/types";

export type ToastTone = "success" | "error";

export type ToastMessage = {
  id: number;
  message: string;
  tone: ToastTone;
};

type ServerBookingState = {
  userId: string;
  bookings: Booking[];
};

type BookingsContextValue = {
  bookings: Booking[];
  ready: boolean;
  /** Server mode is used whenever a signed-in account is available. */
  mode: "server" | "local";
  error: string | null;
  addBooking: (input: NewBooking) => Promise<Booking>;
  cancelBooking: (id: string) => Promise<void>;
  refresh: () => void;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: () => void;
};

const BookingsContext = createContext<BookingsContextValue | null>(null);
const TOAST_DURATION = 4500;

export function BookingsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, backendAvailable } = useAuth();
  const localBookings = useSyncExternalStore(
    subscribeToBookings,
    getBookingsSnapshot,
    getBookingsServerSnapshot,
  );
  const hydrated = useHydrated();
  const serverMode = backendAvailable && Boolean(user);

  const [serverState, setServerState] = useState<ServerBookingState | null>(
    null,
  );
  const [serverVersion, setServerVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setToast({ id: Date.now(), message, tone });
      timeoutRef.current = setTimeout(() => {
        setToast(null);
        timeoutRef.current = null;
      }, TOAST_DURATION);
    },
    [],
  );

  const refresh = useCallback(() => {
    setError(null);
    setServerState(null);
    setServerVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!serverMode || !user) {
      return;
    }

    let cancelled = false;
    const userId = user.id;

    apiFetch<{ bookings: Booking[] }>("/api/bookings")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setServerState({ userId, bookings: data.bookings });
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (cancelled) {
          return;
        }
        setServerState({ userId, bookings: [] });
        setError(errorMessage(requestError));
      });

    return () => {
      cancelled = true;
    };
  }, [serverMode, serverVersion, user]);

  const addBooking = useCallback(
    async (input: NewBooking) => {
      if (!serverMode || !user) {
        throw new Error("Sign in with your lab account to book a room and equipment.");
      }

      const data = await apiFetch<{ booking: Booking }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify(input),
      });

      setServerState((previous) => ({
        userId: user.id,
        bookings:
          previous?.userId === user.id
            ? [...previous.bookings, data.booking]
            : [data.booking],
      }));
      setError(null);
      return data.booking;
    },
    [serverMode, user],
  );

  const cancelBooking = useCallback(
    async (id: string) => {
      if (!serverMode || !user) {
        cancelBookingInStore(id);
        return;
      }

      await apiFetch<{ ok: boolean }>(`/api/bookings/${id}`, {
        method: "DELETE",
      });

      setServerState((previous) =>
        previous?.userId === user.id
          ? {
              userId: previous.userId,
              bookings: previous.bookings.filter(
                (booking) => booking.id !== id,
              ),
            }
          : previous,
      );
      setError(null);
    },
    [serverMode, user],
  );

  useEffect(() => {
    if (hydrated && !serverMode) {
      persistBookings(localBookings);
    }
  }, [localBookings, hydrated, serverMode]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const activeServerState =
    serverMode && user && serverState?.userId === user.id
      ? serverState
      : null;
  const bookings = useMemo(
    () =>
      serverMode ? (activeServerState?.bookings ?? []) : localBookings,
    [activeServerState, localBookings, serverMode],
  );
  const ready = serverMode
    ? Boolean(activeServerState)
    : hydrated && !authLoading;

  const value = useMemo<BookingsContextValue>(
    () => ({
      bookings,
      ready,
      mode: serverMode ? "server" : "local",
      error,
      addBooking,
      cancelBooking,
      refresh,
      toast,
      showToast,
      dismissToast,
    }),
    [
      bookings,
      ready,
      serverMode,
      error,
      addBooking,
      cancelBooking,
      refresh,
      toast,
      showToast,
      dismissToast,
    ],
  );

  return (
    <BookingsContext.Provider value={value}>
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings(): BookingsContextValue {
  const context = useContext(BookingsContext);

  if (!context) {
    throw new Error("useBookings must be used within a BookingsProvider");
  }

  return context;
}
