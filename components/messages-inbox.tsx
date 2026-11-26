"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  AuthPanelSkeleton,
  SetupNotice,
  SignInPrompt,
} from "@/components/auth-notice";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatRelative } from "@/lib/format-time";
import {
  RESPONSIBILITY_LABELS,
  RESPONSIBILITY_STYLES,
} from "@/lib/request-types";
import type { RequestThread } from "@/lib/types";

type Filter = "open" | "resolved" | "all";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
];

export function MessagesInbox() {
  const { user, loading, backendAvailable, setupIssue } = useAuth();
  const [threads, setThreads] = useState<RequestThread[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    apiFetch<{ threads: RequestThread[] }>("/api/requests")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setThreads(data.threads);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(errorMessage(requestError));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, version]);

  function refresh() {
    setReady(false);
    setVersion((current) => current + 1);
  }

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return threads.filter((thread) => {
      if (filter !== "all" && thread.status !== filter) {
        return false;
      }
      if (!search) {
        return true;
      }

      return (
        thread.subject.toLowerCase().includes(search) ||
        thread.itemName.toLowerCase().includes(search) ||
        thread.messages.some((message) =>
          message.body.toLowerCase().includes(search),
        )
      );
    });
  }, [filter, query, threads]);

  if (loading) {
    return <AuthPanelSkeleton label="Loading messages" />;
  }

  if (!backendAvailable) {
    return (
      <div className="space-y-4">
        <SetupNotice message={setupIssue} />
        <p className="text-sm leading-6 text-muted">
          Messages connect lab members with the admins responsible for each room
          and piece of equipment. They turn on with the database.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInPrompt
        title="Sign in to see messages"
        description="Problem reports, software requests and password requests appear here for the sender and the responsible admins."
        nextPath="/messages"
      />
    );
  }

  const openCount = threads.filter((thread) => thread.status === "open").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-line/70 bg-surface/55 p-1">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              aria-pressed={filter === option.value}
              className={cn(
                "h-8 rounded-lg px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                filter === option.value
                  ? "bg-surface-raised text-fg"
                  : "text-muted hover:text-fg",
              )}
            >
              {option.label}
              {option.value === "open" && openCount > 0 ? (
                <span className="ml-1.5 text-[11px] text-accent">
                  {openCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={refresh}
          disabled={!ready}
        >
          <RefreshCw
            className={cn("h-4 w-4", !ready && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      <label className="mt-3 flex h-11 items-center gap-2 rounded-xl border border-line bg-surface/55 px-3.5 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15">
        <Search className="h-4 w-4 text-faint" aria-hidden="true" />
        <span className="sr-only">Search messages</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search requests"
          className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-faint"
        />
      </label>

      {error ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn/20 bg-warn-bg px-4 py-3">
          <p className="text-[13px] leading-5 text-warn">
            Could not load messages: {error}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={refresh}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {!ready ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-2xl border border-line/60 bg-surface/50"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line/80 bg-surface/30 px-6 py-12 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line/70 bg-surface/60 text-accent">
            <MessageSquareText className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-fg">
            {threads.length === 0 ? "No messages yet" : "Nothing matches"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
            {threads.length === 0
              ? "Open a room or a piece of equipment and use Request help to contact the responsible admin."
              : "Try another filter or search term."}
          </p>
          {threads.length === 0 ? (
            <Link
              href="/book"
              className="mt-5 inline-flex text-sm font-medium text-accent hover:text-accent-strong"
            >
              Browse rooms and equipment
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filtered.map((thread) => {
            const lastMessage = thread.messages[thread.messages.length - 1];

            return (
              <Link
                key={thread.id}
                href={`/messages/${thread.id}`}
                className="block rounded-2xl border border-line/90 bg-surface/70 p-4 transition-colors hover:border-line-strong hover:bg-surface-raised/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:p-5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                      RESPONSIBILITY_STYLES[thread.type],
                    )}
                  >
                    {RESPONSIBILITY_LABELS[thread.type]}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em]",
                      thread.status === "open"
                        ? "border-accent/15 bg-accent/10 text-accent"
                        : "border-line/70 bg-white/[0.03] text-faint",
                    )}
                  >
                    {thread.status === "open" ? "Open" : "Resolved"}
                  </span>
                  <span className="ml-auto text-[11px] text-faint">
                    {formatRelative(thread.updatedAt)}
                  </span>
                </div>

                <h2 className="mt-2.5 text-[17px] font-semibold leading-6 tracking-[-0.01em] text-fg">
                  {thread.subject}
                </h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  {thread.itemName}
                </p>

                {lastMessage ? (
                  <p className="mt-2.5 line-clamp-2 text-sm leading-6 text-mist">
                    <span className="text-faint">{lastMessage.senderName}: </span>
                    {lastMessage.body}
                  </p>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-faint">
                  <span>{thread.messages.length} messages</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    {thread.assignees.length}{" "}
                    {thread.assignees.length === 1 ? "admin" : "admins"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
