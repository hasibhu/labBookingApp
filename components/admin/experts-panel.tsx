"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown } from "lucide-react";
import { useBookings } from "@/components/bookings-provider";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass } from "@/components/ui/field";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/cn";
import { equipment } from "@/lib/lab-data";

export function ExpertsPanel() {
  const { showToast } = useBookings();
  const [itemId, setItemId] = useState("");
  const [expertId, setExpertId] = useState("");
  const [expertName, setExpertName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemId || !expertId.trim() || !expertName.trim()) {
      setError("Choose equipment and enter expert details.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/api/items/${itemId}/expert`, {
        method: "PATCH",
        body: JSON.stringify({ expertId: expertId.trim(), expertName: expertName.trim() }),
      });
      showToast("Expert assigned.");
      setExpertId("");
      setExpertName("");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnassign() {
    if (!itemId) {
      setError("Choose equipment first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/api/items/${itemId}/expert`, { method: "DELETE" });
      showToast("Expert removed.");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-line/80 bg-surface/55 p-4 sm:p-5"
      >
        <p className="text-sm font-semibold text-fg">Assign an expert</p>
        <p className="mt-1 text-xs leading-5 text-faint">
          Superadmins can assign an expert to equipment. The expert manages their
          own contact details.
        </p>

        <div className="mt-4 space-y-3">
          <Field label="Equipment" htmlFor="expert-item">
            <div className="relative">
              <select
                id="expert-item"
                value={itemId}
                onChange={(event) => {
                  setItemId(event.target.value);
                  setError(null);
                }}
                className={cn(selectClass(), !itemId && "text-muted")}
              >
                <option value="" disabled>
                  Choose equipment
                </option>
                {equipment.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </Field>

          <Field label="Expert ID" htmlFor="expert-id">
            <input
              id="expert-id"
              value={expertId}
              onChange={(event) => {
                setExpertId(event.target.value);
                setError(null);
              }}
              className={inputClass(false)}
            />
          </Field>

          <Field label="Expert name" htmlFor="expert-name">
            <input
              id="expert-name"
              value={expertName}
              onChange={(event) => {
                setExpertName(event.target.value);
                setError(null);
              }}
              className={inputClass(false)}
            />
          </Field>
        </div>

        {error ? (
          <p className="mt-3 rounded-xl border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Assigning…" : "Assign expert"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleUnassign}
            disabled={submitting}
          >
            Remove expert
          </Button>
        </div>
      </form>
    </div>
  );
}