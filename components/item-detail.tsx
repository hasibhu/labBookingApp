"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Info, MapPin } from "lucide-react";
import { AvailabilityBadge } from "@/components/availability-badge";
import { BackLink } from "@/components/back-link";
import { LocationDialog } from "@/components/location-dialog";
import { ManualDialog } from "@/components/manual-dialog";
import { RequestDialog } from "@/components/request-dialog";
import { UpcomingForItem } from "@/components/upcoming-for-item";
import { Button, buttonStyles } from "@/components/ui/button";
import { useLocations } from "@/components/locations-provider";
import type { Equipment, LabItem } from "@/lib/types";

export function ItemDetail({ item }: { item: LabItem }) {
  const [manualOpen, setManualOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [expert, setExpert] = useState<{
    expertId: string;
    expertName: string;
    expertEmail?: string;
    expertPhone?: string;
  } | null>(null);
  const { getLocation } = useLocations();

  useEffect(() => {
    if (item.kind !== "equipment") {
      return;
    }
    let cancelled = false;
    fetch(`/api/items/${item.id}/expert`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data?.expert) {
          setExpert(data.expert);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [item.id, item.kind]);

  return (
    <div>
      <BackLink href="/book" label="All rooms and equipment" />

      <p className="eyebrow">{item.kind === "room" ? "Room" : "Equipment"}</p>
      <h1 className="mt-2.5 text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.035em] text-fg sm:text-[2.4rem]">
        {item.name}
      </h1>

      {item.kind === "room" ? (
        <p className="mt-2.5 text-[15px] leading-6 text-muted">
          Sysadmin: <span className="text-mist">{item.sysadmin}</span>
        </p>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[15px] leading-6 text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-faint" aria-hidden="true" />
            {getLocation(item as Equipment)}
          </span>
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="rounded-lg px-1.5 py-0.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          >
            Change location
          </button>
          {item.kind === "equipment" && expert ? (
            <span className="inline-flex flex-wrap items-center gap-2 text-[13px] text-mist">
              Expert: {expert.expertName}
              {expert.expertEmail ? (
                <a
                  href={`mailto:${expert.expertEmail}`}
                  className="rounded-lg px-1.5 py-0.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10"
                >
                  Email
                </a>
              ) : null}
              {expert.expertPhone ? (
                <a
                  href={`tel:${expert.expertPhone}`}
                  className="rounded-lg px-1.5 py-0.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10"
                >
                  Call
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="rounded-lg px-1.5 py-0.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
              >
                Message
              </button>
            </span>
          ) : null}
        </div>
      )}

      <div className="mt-5">
        <AvailabilityBadge itemId={item.id} />
      </div>

      <div className="mt-7 space-y-3">
        <Link
          href={`/book/${item.id}/book`}
          className={buttonStyles("primary", "lg", "w-full")}
        >
          Book
        </Link>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => setManualOpen(true)}
          aria-haspopup="dialog"
        >
          Manual
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => setRequestOpen(true)}
          aria-haspopup="dialog"
        >
          Request help
        </Button>
      </div>

      <section className="mt-10 border-t border-line/60 pt-8">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-fg">
          About this {item.kind}
        </h2>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          {item.description}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line/80 bg-white/[0.025] px-3 py-1 text-xs text-mist"
            >
              {tag}
            </span>
          ))}
        </div>
      </section>

      <div className="mt-6 rounded-2xl border border-line/70 bg-surface/45 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Info className="h-4 w-4 text-accent" aria-hidden="true" />
          Good to know
        </p>
        <p className="mt-2 text-sm leading-6 text-muted">{item.tip}</p>
      </div>

      <UpcomingForItem itemId={item.id} />

      {manualOpen ? (
        <ManualDialog item={item} onClose={() => setManualOpen(false)} />
      ) : null}
      {requestOpen ? (
        <RequestDialog item={item} onClose={() => setRequestOpen(false)} />
      ) : null}
      {locationOpen && item.kind === "equipment" ? (
        <LocationDialog
          item={item}
          onClose={() => setLocationOpen(false)}
        />
      ) : null}
    </div>
  );
}
