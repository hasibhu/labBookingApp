"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CalendarPlus,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import { getUpcomingCount } from "@/lib/booking-utils";
import { cn } from "@/lib/cn";
import { useMessageSummary } from "@/lib/use-message-summary";
import { useNow } from "@/lib/use-now";

type TabDefinition = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
};

const TABS: TabDefinition[] = [
  {
    href: "/book",
    label: "Make booking",
    shortLabel: "Book",
    icon: CalendarPlus,
    isActive: (pathname) =>
      pathname === "/book" || pathname.startsWith("/book/"),
  },
  {
    href: "/current",
    label: "Current booking",
    shortLabel: "Current",
    icon: CalendarCheck2,
    isActive: (pathname) =>
      pathname === "/current" || pathname.startsWith("/current/"),
  },
  {
    href: "/messages",
    label: "Messages",
    shortLabel: "Messages",
    icon: MessageSquareText,
    isActive: (pathname) =>
      pathname === "/messages" || pathname.startsWith("/messages/"),
  },
];

type Badge = { count: number; tone: "accent" | "warn"; label: string };

function useTabState() {
  const pathname = usePathname() ?? "";
  const { bookings, ready } = useBookings();
  const now = useNow();
  const upcomingCount =
    ready && now ? getUpcomingCount(bookings, now) : 0;
  const messages = useMessageSummary();

  const badges: Partial<Record<string, Badge>> = {};
  if (upcomingCount > 0) {
    badges["/current"] = {
      count: upcomingCount,
      tone: "accent",
      label: "upcoming",
    };
  }
  if (messages && messages.count > 0) {
    badges["/messages"] =
      messages.kind === "unsolved"
        ? { count: messages.count, tone: "warn", label: "unsolved" }
        : { count: messages.count, tone: "accent", label: "new replies" };
  }

  return {
    tabs: TABS.map((tab) => ({
      ...tab,
      active: tab.isActive(pathname),
    })),
    badges,
  };
}

function TabBadge({ badge }: { badge: Badge | undefined }) {
  if (!badge) {
    return null;
  }

  const shown = badge.count > 99 ? "99+" : String(badge.count);

  return (
    <span
      className={cn(
        "grid min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-semibold",
        badge.tone === "warn"
          ? "bg-warn-bg text-warn"
          : "bg-accent/15 text-accent",
      )}
    >
      {shown}
      <span className="sr-only"> {badge.label}</span>
    </span>
  );
}

export function DesktopTabs() {
  const { tabs, badges } = useTabState();

  return (
    <nav aria-label="Sections" className="hidden sm:block">
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line/70 bg-surface/55 p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                tab.active
                  ? "bg-surface-raised text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "text-muted hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
              <TabBadge badge={badges[tab.href]} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileTabs() {
  const { tabs, badges } = useTabState();

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/60 bg-canvas/90 backdrop-blur-xl sm:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "flex h-12 items-center justify-center gap-2 rounded-xl text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                tab.active
                  ? "bg-accent/10 text-accent"
                  : "text-muted hover:bg-white/[0.035] hover:text-fg",
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{tab.shortLabel}</span>
              <TabBadge badge={badges[tab.href]} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
