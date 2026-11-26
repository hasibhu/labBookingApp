import Link from "next/link";
import { DatabaseZap, LogIn, ShieldAlert } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export function SetupNotice({
  message,
  compact = false,
}: {
  message: string | null;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "rounded-xl border border-warn/20 bg-warn-bg px-4 py-3"
          : "rounded-2xl border border-warn/20 bg-warn-bg p-5"
      }
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-warn">
        <DatabaseZap className="h-4 w-4 shrink-0" aria-hidden="true" />
        Backend setup needed
      </p>
      <p className="mt-2 text-sm leading-6 text-mist">
        {message ??
          "Add MONGODB_URI and AUTH_SECRET to .env, then restart the dev server."}
      </p>
      {compact ? null : (
        <p className="mt-2.5 text-xs leading-5 text-faint">
          Fill the connection details in <code>.env</code>, run{" "}
          <code>npm run seed</code> to create the accounts, then restart{" "}
          <code>npm run dev</code>. Until then the booking app stays in local
          demo mode.
        </p>
      )}
    </div>
  );
}

export function SignInPrompt({
  title = "Sign in to continue",
  description = "Your lab account connects bookings, requests and messages.",
  nextPath = "/book",
}: {
  title?: string;
  description?: string;
  nextPath?: string;
}) {
  return (
    <div className="rounded-2xl border border-line/80 bg-surface/55 p-6 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-accent/15 bg-accent/10 text-accent">
        <LogIn className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-fg">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
        {description}
      </p>
      <Link
        href={`/login?next=${encodeURIComponent(nextPath)}`}
        className={buttonStyles("primary", "md", "mt-5")}
      >
        Sign in
      </Link>
      <p className="mt-3 text-xs text-faint">
        No account yet? Ask a lab admin for a username.
      </p>
    </div>
  );
}

export function AccessDenied({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-danger/20 bg-danger-bg p-6 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-danger/20 bg-danger-bg text-danger">
        <ShieldAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-fg">Restricted area</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
        {message}
      </p>
      <Link
        href="/book"
        className={buttonStyles("secondary", "md", "mt-5")}
      >
        Back to booking
      </Link>
    </div>
  );
}

export function AuthPanelSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div
      className="space-y-3"
      aria-busy="true"
      aria-label={`${label}…`}
    >
      <div className="h-28 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
      <div className="h-20 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
      <div className="h-20 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
    </div>
  );
}
