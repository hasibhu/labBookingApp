"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogIn,
  LogOut,
  MessageSquareText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ROLE_LABELS } from "@/lib/request-types";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AccountMenu() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (loading) {
    return (
      <span
        className="h-9 w-9 animate-pulse rounded-xl border border-line/60 bg-surface/60"
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className={buttonStyles("secondary", "sm", "shrink-0")}
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    );
  }

  async function handleSignOut() {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    try {
      await logout();
      setOpen(false);
      router.push("/book");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className="flex h-9 items-center gap-2 rounded-xl border border-line/80 bg-surface/55 px-1.5 text-left transition-colors hover:border-line-strong hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-accent/15 text-[10px] font-semibold text-accent">
          {initials(user.name) || "?"}
        </span>
        <span className="hidden max-w-24 truncate text-[13px] font-medium text-fg md:inline">
          {user.name}
        </span>
        <ChevronDown
          className={cn(
            "mr-1 hidden h-3.5 w-3.5 text-faint transition-transform md:inline",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          onClick={() => setOpen(false)}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 overflow-hidden rounded-2xl border border-line-strong bg-[#1c2026] p-1.5 shadow-2xl"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-fg">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            <span className="mt-1.5 inline-flex rounded-full border border-accent/20 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <div className="my-1 h-px bg-line/70" />

          <Link
            href="/messages"
            role="menuitem"
            className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm text-mist transition-colors hover:bg-white/[0.05] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          >
            <MessageSquareText className="h-4 w-4 text-muted" aria-hidden="true" />
            Messages
          </Link>

          <Link
            href="/profile"
            role="menuitem"
            className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm text-mist transition-colors hover:bg-white/[0.05] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          >
            <UserRound className="h-4 w-4 text-muted" aria-hidden="true" />
            Profile
          </Link>

          {user.role === "superadmin" || user.role === "admin" ? (
            <Link
              href="/admin"
              role="menuitem"
              className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm text-mist transition-colors hover:bg-white/[0.05] hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            >
              <ShieldCheck className="h-4 w-4 text-muted" aria-hidden="true" />
              {user.role === "superadmin" ? "Admin tools" : "Manage people"}
            </Link>
          ) : null}

          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-muted transition-colors hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
