"use client";

import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import { useLocations } from "@/components/locations-provider";
import { useCatalog } from "@/lib/use-catalog";
import type { Equipment, LabItem } from "@/lib/types";

function ItemSection({
  title,
  countLabel,
  items,
  getLocation,
}: {
  title: string;
  countLabel: string;
  items: LabItem[];
  getLocation: (item: Equipment) => string;
}) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-fg">
          {title}
        </h2>
        <span className="pb-0.5 text-xs text-faint">{countLabel}</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line/80 bg-surface/70 divide-y divide-line/70">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/book/${item.id}`}
            className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.04] focus-visible:outline-none"
          >
            <div className="min-w-0">
              <p className="text-[17px] font-medium leading-6 text-fg">
                {item.name}
              </p>
              {item.kind === "equipment" ? (
                <p className="mt-0.5 text-[13.5px] leading-5 text-muted">
                  {getLocation(item)}
                </p>
              ) : null}
            </div>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-muted"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Catalog() {
  const { getLocation } = useLocations();
  const { rooms, equipment, ready } = useCatalog();

  if (!ready) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading rooms and equipment">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-16 animate-pulse rounded-2xl border border-line/60 bg-surface/50"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-9">
      <ItemSection
        title="Rooms"
        countLabel={`${rooms.length} spaces`}
        items={rooms}
        getLocation={getLocation}
      />
      <ItemSection
        title="Equipment"
        countLabel={`${equipment.length} items`}
        items={equipment}
        getLocation={getLocation}
      />

      <aside className="rounded-2xl border border-line/70 bg-surface/40 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
          Before you book
        </p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Include setup and cleanup time in your slot. You can cancel any
          reservation from the Current booking tab. Equipment locations are
          updated by lab members as things move.
        </p>
      </aside>
    </div>
  );
}
