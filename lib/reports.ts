import type { ProblemReport } from "./types";
import { createId } from "./create-id";

const STORAGE_KEY = "labapp:reports:v1";

export function saveProblemReport(
  report: Omit<ProblemReport, "id" | "createdAt">,
): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed) ? parsed : [];

    const next: ProblemReport = {
      ...report,
      id: createId("report"),
      createdAt: new Date().toISOString(),
    };

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([next, ...existing]),
    );
    return true;
  } catch {
    return false;
  }
}
