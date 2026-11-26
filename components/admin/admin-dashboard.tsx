"use client";

import { useState } from "react";
import {
  Activity,
  ClipboardList,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AssignmentsPanel } from "@/components/admin/assignments-panel";
import { ExpertsPanel } from "@/components/admin/experts-panel";
import { UsagePanel } from "@/components/admin/usage-panel";
import { UsersPanel } from "@/components/admin/users-panel";
import { useAuth } from "@/components/auth-provider";
import {
  AccessDenied,
  AuthPanelSkeleton,
  SetupNotice,
  SignInPrompt,
} from "@/components/auth-notice";
import { cn } from "@/lib/cn";
import { ROLE_LABELS } from "@/lib/request-types";

type AdminTab = "assignments" | "experts" | "users" | "usage";

const TABS: Array<{
  value: AdminTab;
  label: string;
  icon: LucideIcon;
  superadminOnly: boolean;
}> = [
  {
    value: "assignments",
    label: "Assignments",
    icon: ClipboardList,
    superadminOnly: true,
  },
  {
    value: "experts",
    label: "Experts",
    icon: ClipboardList,
    superadminOnly: true,
  },
  { value: "users", label: "People", icon: Users, superadminOnly: false },
  { value: "usage", label: "Usage log", icon: Activity, superadminOnly: true },
];

export function AdminDashboard() {
  const { user, loading, backendAvailable, setupIssue } = useAuth();
  const isSuperadmin = user?.role === "superadmin";
  const [tab, setTab] = useState<AdminTab | null>(null);

  if (loading) {
    return <AuthPanelSkeleton label="Checking access" />;
  }

  if (!backendAvailable) {
    return <SetupNotice message={setupIssue} />;
  }

  if (!user) {
    return (
      <SignInPrompt
        title="Sign in as a lab admin"
        description="Admin tools are only available to lab admin and superadmin accounts."
        nextPath="/admin"
      />
    );
  }

  if (user.role === "user") {
    return (
      <AccessDenied message="Only lab admins and the superadmin can manage people, assignments and the usage log." />
    );
  }

  const visibleTabs = TABS.filter((option) => isSuperadmin || !option.superadminOnly);
  const activeTab: AdminTab =
    tab && visibleTabs.some((option) => option.value === tab)
      ? tab
      : visibleTabs[0].value;

  return (
    <div>
      <div className="rounded-2xl border border-accent/15 bg-accent/[0.06] p-4">
        <p className="text-sm font-semibold text-fg">
          Signed in as {user.name}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          @{user.username} · {ROLE_LABELS[user.role]}
        </p>
        <p className="mt-2 text-xs leading-5 text-faint">
          {isSuperadmin
            ? "Assign responsibility per item and request type, manage people, and review the last 90 days of usage."
            : "Add members, deactivate or remove accounts, and reset forgotten passwords. Admin assignments are managed by the superadmin."}
        </p>
      </div>

      {visibleTabs.length > 1 ? (
        <div className="no-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-xl border border-line/70 bg-surface/55 p-1">
          {visibleTabs.map((option) => {
            const Icon = option.icon;
            const active = activeTab === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTab(option.value)}
                aria-pressed={active}
                className={cn(
                  "flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                  active
                    ? "bg-surface-raised text-fg"
                    : "text-muted hover:text-fg",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5">
        {activeTab === "assignments" ? <AssignmentsPanel /> : null}
        {activeTab === "experts" ? <ExpertsPanel /> : null}
        {activeTab === "users" ? <UsersPanel /> : null}
        {activeTab === "usage" ? <UsagePanel /> : null}
      </div>
    </div>
  );
}
