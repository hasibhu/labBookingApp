import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-8 pt-16 sm:px-6 sm:pt-24">
      <p className="eyebrow">404</p>
      <h1 className="mt-2.5 text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.035em] text-fg">
        That room or item doesn&apos;t exist.
      </h1>
      <p className="mt-3 text-[15px] leading-7 text-muted">
        It may have been renamed or removed. Head back to the full list to pick
        another space or piece of equipment.
      </p>
      <Link
        href="/book"
        className={buttonStyles("primary", "md", "mt-6")}
      >
        All rooms and equipment
      </Link>
    </div>
  );
}
