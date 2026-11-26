import type { Metadata } from "next";
import { MessagesInbox } from "@/components/messages-inbox";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Messages",
};

export default function MessagesPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
      <PageHero
        eyebrow="Messages"
        title="Requests"
        subtitle="Problem reports, software installs and password requests shared with the responsible admins. Threads stay for 30 days after the last reply."
      />
      <MessagesInbox />
    </div>
  );
}
