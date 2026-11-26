import type { Metadata } from "next";
import { Catalog } from "@/components/catalog";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Make booking",
};

export default function BookPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
      <PageHero
        eyebrow="Lab booking"
        title="Lab booking"
        subtitle="Pick a room or a piece of equipment. Sign in to sync bookings, messages and locations with the lab."
      />
      <Catalog />
    </div>
  );
}
