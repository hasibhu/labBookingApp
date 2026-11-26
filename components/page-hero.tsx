import { cn } from "@/lib/cn";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  className?: string;
};

export function PageHero({
  eyebrow,
  title,
  subtitle,
  className,
}: PageHeroProps) {
  return (
    <header className={cn("mb-8", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2.5 text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.035em] text-fg sm:text-[2.35rem]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-2.5 max-w-xl text-[1.02rem] leading-7 text-muted">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
