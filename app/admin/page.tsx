import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Admin tools",
};

export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
      <PageHero
        eyebrow="Lab admin"
        title="Admin tools"
        subtitle="Manage people and, for the superadmin, who handles problems, software installs and password requests for each room and device."
      />
      <AdminDashboard />
    </div>
  );
}
