"use client";

import { Check, CircleAlert, X } from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import { cn } from "@/lib/cn";

export function Toast() {
  const { toast, dismissToast } = useBookings();

  if (!toast) {
    return null;
  }

  const Icon = toast.tone === "success" ? Check : CircleAlert;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 sm:bottom-6">
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line-strong bg-[#20252c]/95 px-4 py-3 shadow-2xl backdrop-blur-xl animate-toast-in"
      >
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full",
            toast.tone === "success"
              ? "bg-free-bg text-free"
              : "bg-danger-bg text-danger",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="flex-1 text-sm font-medium leading-5 text-fg">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-white/[0.05] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
