import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const controlBase =
  "w-full rounded-xl border bg-[#171a1f] text-base text-fg outline-none transition-colors placeholder:text-faint focus:ring-2 disabled:opacity-50";

const normalBorder =
  "border-line hover:border-line-strong focus:border-accent/70 focus:ring-accent/15";

const errorBorder =
  "border-danger/60 hover:border-danger/70 focus:border-danger/70 focus:ring-danger/10";

export function inputClass(hasError = false): string {
  return cn(
    controlBase,
    "h-[52px] px-4",
    hasError ? errorBorder : normalBorder,
  );
}

export function textareaClass(hasError = false): string {
  return cn(
    controlBase,
    "min-h-[104px] resize-y px-4 py-3.5 leading-6",
    hasError ? errorBorder : normalBorder,
  );
}

export function selectClass(hasError = false): string {
  return cn(
    controlBase,
    "h-[52px] appearance-none px-4 pr-10",
    hasError ? errorBorder : normalBorder,
  );
}

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
};

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: FieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-2 block text-[15px] font-medium text-fg"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-[13px] text-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
