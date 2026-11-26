import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
      <PageHero
        eyebrow="Account"
        title="Your profile"
        subtitle="Update your name, phone number and password."
      />
      <ProfileForm />
    </div>
  );
}
