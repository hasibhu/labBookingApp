"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  KeyRound,
  Send,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Field,
  inputClass,
  textareaClass,
} from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { apiFetch, errorMessage } from "@/lib/client-api";
import {
  RESPONSIBILITY_HINTS,
  RESPONSIBILITY_LABELS,
} from "@/lib/request-types";
import { saveProblemReport } from "@/lib/reports";
import type {
  LabItem,
  RequestThread,
  ResponsibilityType,
} from "@/lib/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TYPE_ICONS: Record<ResponsibilityType, LucideIcon> = {
  problem: Wrench,
  software: Download,
  password: KeyRound,
};

const MESSAGE_LABELS: Record<ResponsibilityType, string> = {
  problem: "What needs fixing?",
  software: "What should be installed?",
  password: "What access do you need?",
};

const MESSAGE_PLACEHOLDERS: Record<ResponsibilityType, string> = {
  problem:
    "Describe the issue, e.g. a broken cable, a damaged headset or a room problem.",
  software:
    "Name the software and version, and say which computer or room it is for.",
  password:
    "Explain which account or shared login you need help with. Never send an existing password.",
};

type LocalValues = {
  name: string;
  email: string;
};

export function RequestDialog({
  item,
  onClose,
}: {
  item: LabItem;
  onClose: () => void;
}) {
  const { user, loading, backendAvailable } = useAuth();
  const [type, setType] = useState<ResponsibilityType>("problem");
  const [message, setMessage] = useState("");
  const [localValues, setLocalValues] = useState<LocalValues>({
    name: user?.name ?? "",
    email: user?.email ?? "",
  });
  const [errors, setErrors] = useState<{
    message?: string;
    name?: string;
    email?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<RequestThread | null>(null);
  const [localSaved, setLocalSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = message.trim();
    const nextErrors: typeof errors = {};

    if (!backendAvailable) {
      if (!localValues.name.trim()) {
        nextErrors.name = "Enter your name.";
      }
      if (!localValues.email.trim()) {
        nextErrors.email = "Enter your email address.";
      } else if (!EMAIL_PATTERN.test(localValues.email.trim())) {
        nextErrors.email = "Enter a valid email address.";
      }
    }

    if (!trimmedMessage) {
      nextErrors.message =
        type === "problem" ? "Describe the problem." : "Describe your request.";
    } else if (trimmedMessage.length < 10) {
      nextErrors.message = "Add a little more detail (at least 10 characters).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (!backendAvailable) {
      const didSave = saveProblemReport({
        itemId: item.id,
        itemName: item.name,
        name: localValues.name.trim(),
        email: localValues.email.trim(),
        message: trimmedMessage,
      });

      if (!didSave) {
        setFormError(
          "Could not save the report in this browser. Please try again.",
        );
        return;
      }

      setLocalSaved(true);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const data = await apiFetch<{ thread: RequestThread }>("/api/requests", {
        method: "POST",
        body: JSON.stringify({
          type,
          itemId: item.id,
          message: trimmedMessage,
        }),
      });
      setSent(data.thread);
    } catch (requestError) {
      setFormError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  const title = backendAvailable ? "Request help" : "Report a problem";

  if (loading) {
    return (
      <Modal
        title={title}
        description={`Preparing a request for ${item.name}.`}
        onClose={onClose}
      >
        <div className="space-y-3" aria-busy="true" aria-label="Loading request form">
          <div className="h-[52px] animate-pulse rounded-xl bg-surface-raised" />
          <div className="h-[104px] animate-pulse rounded-xl bg-surface-raised" />
          <div className="h-12 animate-pulse rounded-xl bg-surface-raised" />
        </div>
      </Modal>
    );
  }

  if (backendAvailable && !user) {
    return (
      <Modal
        title="Sign in to send a request"
        description="Requests and replies are kept in your lab message area."
        onClose={onClose}
      >
        <div className="rounded-2xl border border-accent/15 bg-accent/[0.06] p-4">
          <p className="text-sm leading-6 text-mist">
            Sign in so the responsible admin can reply to you and so the
            conversation stays in your Messages tab for 30 days.
          </p>
        </div>
        <div className="mt-5 flex gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Link
            href={`/login?next=${encodeURIComponent(`/book/${item.id}`)}`}
            className={buttonStyles("primary", "md", "flex-1")}
          >
            Sign in
          </Link>
        </div>
      </Modal>
    );
  }

  const complete = sent || localSaved;

  if (complete) {
    return (
      <Modal
        title={sent ? "Request sent" : "Report saved"}
        onClose={onClose}
      >
        <div className="py-2 text-center" role="status">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-free-bg text-free">
            <Check className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-fg">
            {sent ? "The lab team has your request" : "Thanks for the report"}
          </h3>
          {sent ? (
            <>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                Visible to{" "}
                <span className="text-mist">
                  {sent.assignees.map((assignee) => assignee.name).join(", ")}
                </span>{" "}
                and in your Messages tab. The thread stays for 30 days after the
                last reply.
              </p>
              <Link
                href={`/messages/${sent.id}`}
                className={buttonStyles("primary", "md", "mt-6 w-full")}
              >
                Open conversation
              </Link>
              <Button
                type="button"
                variant="secondary"
                className="mt-2 w-full"
                onClick={onClose}
              >
                Done
              </Button>
            </>
          ) : (
            <>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                {localValues.name.trim()}, this demo stores the report in your
                browser. Connect MongoDB and sign in to send it to the
                responsible admin instead.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-6 w-full"
                onClick={onClose}
              >
                Done
              </Button>
            </>
          )}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={title}
      description={
        backendAvailable
          ? `Tell the responsible people about ${item.name}.`
          : `Tell the lab team what needs fixing with ${item.name}.`
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        {backendAvailable ? (
          <fieldset>
            <legend className="mb-2 block text-[15px] font-medium text-fg">
              What do you need?
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(RESPONSIBILITY_LABELS) as ResponsibilityType[]).map(
                (option) => {
                  const Icon = TYPE_ICONS[option];
                  const selected = type === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setType(option);
                        setErrors((previous) => ({
                          ...previous,
                          message: undefined,
                        }));
                      }}
                      className={`rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                        selected
                          ? "border-accent/60 bg-accent/[0.08]"
                          : "border-line bg-surface/55 hover:border-line-strong"
                      }`}
                    >
                      <span
                        className={`flex items-center gap-2 text-[13px] font-semibold ${
                          selected ? "text-accent" : "text-fg"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {RESPONSIBILITY_LABELS[option]}
                      </span>
                    </button>
                  );
                },
              )}
            </div>
            <p className="mt-2 text-xs leading-5 text-faint">
              {RESPONSIBILITY_HINTS[type]}
            </p>
          </fieldset>
        ) : (
          <div className="rounded-xl border border-warn/20 bg-warn-bg px-4 py-3">
            <p className="text-[13px] leading-5 text-warn">
              Demo mode: only problem reports can be saved locally. Connect the
              backend to send problem, software and password requests to the
              responsible admins.
            </p>
          </div>
        )}

        {!backendAvailable ? (
          <div className="mt-4 space-y-4">
            <Field
              label="Your name"
              htmlFor="request-name"
              error={errors.name}
            >
              <input
                id="request-name"
                name="name"
                autoComplete="name"
                value={localValues.name}
                onChange={(event) => {
                  setLocalValues((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }));
                  setErrors((previous) => ({
                    ...previous,
                    name: undefined,
                  }));
                }}
                placeholder="Your full name"
                className={inputClass(Boolean(errors.name))}
                aria-invalid={errors.name ? true : undefined}
              />
            </Field>

            <Field
              label="Email"
              htmlFor="request-email"
              error={errors.email}
            >
              <input
                id="request-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={localValues.email}
                onChange={(event) => {
                  setLocalValues((previous) => ({
                    ...previous,
                    email: event.target.value,
                  }));
                  setErrors((previous) => ({
                    ...previous,
                    email: undefined,
                  }));
                }}
                placeholder="name@university.edu"
                className={inputClass(Boolean(errors.email))}
                aria-invalid={errors.email ? true : undefined}
              />
            </Field>
          </div>
        ) : (
          <p className="mt-3 text-xs text-faint">
            Sending as {user?.name} ({user?.email})
          </p>
        )}

        <div className="mt-4">
          <Field
            label={backendAvailable ? MESSAGE_LABELS[type] : "What needs fixing?"}
            htmlFor="request-message"
            error={errors.message}
          >
            <textarea
              id="request-message"
              name="message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setErrors((previous) => ({
                  ...previous,
                  message: undefined,
                }));
              }}
              placeholder={
                backendAvailable
                  ? MESSAGE_PLACEHOLDERS[type]
                  : MESSAGE_PLACEHOLDERS.problem
              }
              className={textareaClass(Boolean(errors.message))}
              aria-invalid={errors.message ? true : undefined}
            />
          </Field>
        </div>

        {formError ? (
          <p className="mt-4 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <p className="mt-4 text-xs leading-5 text-faint">
          {backendAvailable
            ? "The request goes to the admins responsible for this item. Replies stay visible for 30 days after the last message."
            : "Frontend demo — reports are saved locally in this browser."}
        </p>

        <div className="mt-5 flex gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? "Sending…"
              : backendAvailable
                ? "Send request"
                : "Send report"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
