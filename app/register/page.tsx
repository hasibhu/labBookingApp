import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Accounts",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
      <div className="rounded-3xl border border-line/80 bg-surface/55 p-6 text-center sm:p-7">
        <p className="eyebrow">Accounts</p>
        <h1 className="mt-2 text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-fg">
          Ask a lab admin
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Lab accounts are created by the lab admins. They will give you a
          username. Use it to sign in and choose your password the first time.
        </p>
        <Link href="/login" className={buttonStyles("primary", "md", "mt-6")}>
          Go to sign in
        </Link>
      </div>
    </div>
  );
}
