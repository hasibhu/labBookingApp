"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { SetupNotice } from "@/components/auth-notice";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { errorMessage } from "@/lib/client-api";

type Step =
  | { kind: "sign_in" }
  | { kind: "set_password"; username: string };

type FieldErrors = {
  identifier?: string;
  password?: string;
  confirm?: string;
};

function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") ? next : "/book";
}

export function AuthForm() {
  const router = useRouter();
  const { login, setPassword, loading, backendAvailable, setupIssue } =
    useAuth();
  const [step, setStep] = useState<Step>({ kind: "sign_in" });
  const [identifier, setIdentifier] = useState("");
  const [password, setPasswordValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetToSignIn() {
    setStep({ kind: "sign_in" });
    setPasswordValue("");
    setConfirm("");
    setErrors({});
    setFormError(null);
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = "Enter your username.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const result = await login({
        identifier: identifier.trim(),
        password,
      });

      if (result.status === "needs_password") {
        setStep({ kind: "set_password", username: result.username });
        setPasswordValue("");
        setConfirm("");
        setErrors({});
        setSubmitting(false);
        return;
      }

      router.push(nextPath());
      router.refresh();
    } catch (requestError) {
      setFormError(errorMessage(requestError));
      setSubmitting(false);
    }
  }

  async function handleSetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step.kind !== "set_password") {
      return;
    }

    const nextErrors: FieldErrors = {};
    if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (confirm !== password) {
      nextErrors.confirm = "The passwords do not match.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await setPassword({ username: step.username, password });
      router.push(nextPath());
      router.refresh();
    } catch (requestError) {
      setFormError(errorMessage(requestError));
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div
        className="space-y-3 rounded-3xl border border-line/80 bg-surface/55 p-6"
        aria-busy="true"
        aria-label="Checking backend"
      >
        <div className="h-4 w-24 animate-pulse rounded bg-surface-raised" />
        <div className="h-10 w-52 animate-pulse rounded bg-surface-raised" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-raised" />
        <div className="mt-4 h-[52px] animate-pulse rounded-xl bg-surface-raised" />
        <div className="h-[52px] animate-pulse rounded-xl bg-surface-raised" />
        <div className="h-12 animate-pulse rounded-xl bg-surface-raised" />
      </div>
    );
  }

  if (!backendAvailable) {
    return (
      <div className="space-y-4">
        <SetupNotice message={setupIssue} />
        <div className="rounded-2xl border border-line/80 bg-surface/55 p-5">
          <h2 className="text-lg font-semibold text-fg">
            You can still book in demo mode
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            The booking catalog, local reservations and problem reports keep
            working without a database. Messages, accounts and assignments turn
            on as soon as the environment is filled in.
          </p>
          <Link
            href="/book"
            className="mt-4 inline-flex text-sm font-medium text-accent hover:text-accent-strong"
          >
            Back to booking
          </Link>
        </div>
      </div>
    );
  }

  if (step.kind === "set_password") {
    return (
      <form
        onSubmit={handleSetPassword}
        noValidate
        className="rounded-3xl border border-line/80 bg-surface/55 p-6 sm:p-7"
      >
        <p className="eyebrow">First sign-in</p>
        <h1 className="mt-2 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-fg">
          Choose a password
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Your account{" "}
          <span className="font-medium text-mist">@{step.username}</span> does
          not have a password yet. Set one to finish signing in.
        </p>

        <div className="mt-6 space-y-4">
          <Field
            label="New password"
            htmlFor="auth-new-password"
            error={errors.password}
            hint="At least 8 characters."
          >
            <input
              id="auth-new-password"
              name="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPasswordValue(event.target.value);
                setErrors((previous) => ({ ...previous, password: undefined }));
              }}
              placeholder="Choose a password"
              className={inputClass(Boolean(errors.password))}
              aria-invalid={errors.password ? true : undefined}
            />
          </Field>

          <Field
            label="Repeat password"
            htmlFor="auth-confirm-password"
            error={errors.confirm}
          >
            <input
              id="auth-confirm-password"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setErrors((previous) => ({ ...previous, confirm: undefined }));
              }}
              placeholder="Type it again"
              className={inputClass(Boolean(errors.confirm))}
              aria-invalid={errors.confirm ? true : undefined}
            />
          </Field>
        </div>

        {formError ? (
          <p className="mt-4 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="mt-5 w-full"
          disabled={submitting}
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Saving…" : "Save password and continue"}
        </Button>

        <p className="mt-5 text-center text-sm text-muted">
          <button
            type="button"
            onClick={resetToSignIn}
            className="font-medium text-accent hover:text-accent-strong"
          >
            Use a different username
          </button>
        </p>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSignIn}
      noValidate
      className="rounded-3xl border border-line/80 bg-surface/55 p-6 sm:p-7"
    >
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-fg">
        Sign in
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Use the username a lab admin gave you. First time here? Enter your
        username and leave the password empty.
      </p>

      <div className="mt-6 space-y-4">
        <Field
          label="Username"
          htmlFor="auth-identifier"
          error={errors.identifier}
        >
          <input
            id="auth-identifier"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={identifier}
            onChange={(event) => {
              setIdentifier(event.target.value);
              setErrors((previous) => ({ ...previous, identifier: undefined }));
            }}
            placeholder="e.g. mara.klein"
            className={inputClass(Boolean(errors.identifier))}
            aria-invalid={errors.identifier ? true : undefined}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="auth-password"
          error={errors.password}
          hint="Leave empty if you have not chosen a password yet."
        >
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPasswordValue(event.target.value)}
            placeholder="Your password"
            className={inputClass(Boolean(errors.password))}
            aria-invalid={errors.password ? true : undefined}
          />
        </Field>
      </div>

      {formError ? (
        <p className="mt-4 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
          {formError}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        className="mt-5 w-full"
        disabled={submitting}
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        {submitting ? "Checking…" : "Continue"}
      </Button>

      <p className="mt-5 text-center text-xs leading-5 text-faint">
        Forgot your password or username? Ask a lab admin to reset your access.
        Accounts are created by lab admins.
      </p>
    </form>
  );
}
