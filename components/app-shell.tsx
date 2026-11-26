"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { useAuth } from "@/components/auth-provider";
import { DesktopTabs, MobileTabs } from "@/components/tab-nav";
import { Toast } from "@/components/toast";

export function AppShell({ children }: { children: ReactNode }) {
  const { loading, backendAvailable } = useAuth();
  const statusLabel = loading
    ? "Connecting"
    : backendAvailable
      ? "Connected"
      : "Local demo";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line/50 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6">
          <Link
            href="/book"
            className="group flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"
            aria-label="LabApp home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/15 bg-accent/10 text-accent transition-colors group-hover:bg-accent/15">
              <FlaskConical className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-fg">
                LabApp
              </span>
              <span className="text-[10px] font-medium uppercase leading-4 tracking-[0.18em] text-faint">
                Lab booking
              </span>
            </span>
          </Link>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <DesktopTabs />
            <span className="hidden items-center gap-1.5 rounded-full border border-line/80 bg-surface/50 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-faint lg:inline-flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendAvailable ? "bg-free" : "bg-accent/70"
                }`}
              />
              {statusLabel}
            </span>
            <AccountMenu />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mx-auto w-full max-w-2xl px-4 pb-28 pt-10 text-center text-[11px] leading-5 text-faint sm:px-6 sm:pb-8">
        {backendAvailable
          ? "Lab account · messages stay for 30 days · usage data for 90 days."
          : "Frontend demo · bookings and reports stay in this browser."}
      </footer>

      <MobileTabs />
      <Toast />
    </div>
  );
}
