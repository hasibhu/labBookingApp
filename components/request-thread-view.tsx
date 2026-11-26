"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  AuthPanelSkeleton,
  SetupNotice,
  SignInPrompt,
} from "@/components/auth-notice";
import { BackLink } from "@/components/back-link";
import { useBookings } from "@/components/bookings-provider";
import { Button } from "@/components/ui/button";
import { textareaClass } from "@/components/ui/field";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format-time";
import {
  RESPONSIBILITY_LABELS,
  RESPONSIBILITY_STYLES,
  ROLE_LABELS,
} from "@/lib/request-types";
import type { RequestThread } from "@/lib/types";

export function RequestThreadView({ id }: { id: string }) {
  const { user, loading, backendAvailable, setupIssue } = useAuth();
  const { showToast } = useBookings();
  const [state, setState] = useState<{
    id: string;
    thread: RequestThread | null;
    error: string | null;
  } | null>(null);
  const [version, setVersion] = useState(0);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    apiFetch<{ thread: RequestThread }>(`/api/requests/${id}`)
      .then((data) => {
        if (!cancelled) {
          setState({ id, thread: data.thread, error: null });
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setState({
            id,
            thread: null,
            error: errorMessage(requestError),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, user, version]);

  const current = state?.id === id ? state : null;
  const thread = current?.thread ?? null;
  const error = current?.error ?? null;
  const ready = Boolean(current);

  function refresh() {
    setState(null);
    setVersion((currentVersion) => currentVersion + 1);
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!reply.trim() || replying) {
      return;
    }

    setReplying(true);
    try {
      const data = await apiFetch<{ thread: RequestThread }>(
        `/api/requests/${id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ message: reply.trim() }),
        },
      );
      setState({ id, thread: data.thread, error: null });
      setReply("");
      showToast("Reply sent.");
    } catch (requestError) {
      showToast(errorMessage(requestError), "error");
    } finally {
      setReplying(false);
    }
  }

  async function toggleStatus() {
    if (!thread || savingStatus) {
      return;
    }

    const nextStatus = thread.status === "open" ? "resolved" : "open";
    setSavingStatus(true);

    try {
      const data = await apiFetch<{ thread: RequestThread }>(
        `/api/requests/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      setState({ id, thread: data.thread, error: null });
      showToast(
        nextStatus === "resolved" ? "Request resolved." : "Request reopened.",
      );
    } catch (requestError) {
      showToast(errorMessage(requestError), "error");
    } finally {
      setSavingStatus(false);
    }
  }

  if (loading) {
    return <AuthPanelSkeleton label="Loading conversation" />;
  }

  if (!backendAvailable) {
    return <SetupNotice message={setupIssue} />;
  }

  if (!user) {
    return (
      <SignInPrompt
        title="Sign in to open this request"
        description="Request threads are private to the sender and the responsible admins."
        nextPath={`/messages/${id}`}
      />
    );
  }

  if (!ready) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading thread">
        <div className="h-32 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
        <div className="h-24 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
        <div className="h-24 animate-pulse rounded-2xl border border-line/60 bg-surface/50" />
      </div>
    );
  }

  if (error || !thread) {
    return (
      <div>
        <BackLink href="/messages" label="All messages" />
        <div className="rounded-2xl border border-warn/20 bg-warn-bg p-5">
          <p className="text-sm leading-6 text-warn">
            {error ?? "This request is no longer available."}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={refresh}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const canManage =
    user.role === "superadmin" ||
    thread.assignees.some((assignee) => assignee.userId === user.id);

  return (
    <div>
      <BackLink href="/messages" label="All messages" />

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
      </div>

      <h1 className="mt-3 text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.03em] text-fg sm:text-[2rem]">
        {thread.subject}
      </h1>
      <p className="mt-1 text-sm text-muted">
        <Link
          href={`/book/${thread.itemId}`}
          className="font-medium text-accent hover:text-accent-strong"
        >
          {thread.itemName}
        </Link>
      </p>

      <div className="mt-4 rounded-2xl border border-line/70 bg-surface/50 p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
            Requested by {thread.createdBy.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {thread.assignees.map((assignee) => assignee.name).join(", ")}
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-faint">
          Messages are kept for 30 days after the last reply · expires{" "}
          {formatDate(thread.expiresAt)}
        </p>
      </div>

      {canManage ? (
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void toggleStatus()}
            disabled={savingStatus}
          >
            {thread.status === "open" ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {savingStatus ? "Saving…" : "Mark resolved"}
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {savingStatus ? "Saving…" : "Reopen request"}
              </>
            )}
          </Button>
        </div>
      ) : null}

      <section className="mt-6 space-y-3" aria-label="Conversation">
        {thread.messages.map((message) => {
          const own = message.senderId === user.id;

          return (
            <article
              key={message.id}
              className={cn("flex", own ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[92%] rounded-2xl border px-4 py-3 sm:max-w-[85%]",
                  own
                    ? "border-accent/20 bg-accent/[0.08]"
                    : "border-line/80 bg-surface/70",
                )}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                  <span
                    className={cn(
                      "font-semibold",
                      own ? "text-accent" : "text-mist",
                    )}
                  >
                    {message.senderName}
                  </span>
                  <span className="text-faint">
                    {ROLE_LABELS[message.senderRole]}
                  </span>
                  <span className="ml-auto text-faint">
                    {formatDateTime(message.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-fg">
                  {message.body}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <form
        onSubmit={handleReply}
        className="mt-6 rounded-2xl border border-line/80 bg-surface/50 p-4"
      >
        <label
          htmlFor="thread-reply"
          className="flex items-center gap-2 text-sm font-semibold text-fg"
        >
          <MessageSquareText className="h-4 w-4 text-accent" aria-hidden="true" />
          Reply
        </label>
        <p className="mt-1 text-xs leading-5 text-faint">
          {thread.status === "resolved"
            ? "Sending a reply reopens this request."
            : canManage
              ? "Your reply is visible to the sender and the other responsible admins."
              : "Your reply is visible to the responsible admins."}
        </p>
        <textarea
          id="thread-reply"
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          placeholder="Write a reply…"
          className={cn(textareaClass(), "mt-3 min-h-[96px]")}
          maxLength={4000}
        />
        <div className="mt-3 flex justify-end">
          <Button
            type="submit"
            disabled={replying || reply.trim().length === 0}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {replying ? "Sending…" : "Send reply"}
          </Button>
        </div>
      </form>
    </div>
  );
}
