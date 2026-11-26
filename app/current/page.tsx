import type { Metadata } from "next";
import { CurrentBookings } from "@/components/current-bookings";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Current booking",
};

export default function CurrentPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
      <PageHero
        eyebrow="Current booking"
        title="Your bookings"
        subtitle="Upcoming and past reservations for your lab account, or on this device in demo mode."
      />
      <CurrentBookings />
    </div>
  );
}
