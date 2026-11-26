"use client";

import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { LabItem } from "@/lib/types";

type ManualSection = {
  title: string;
  items: string[];
};

function getManualSections(item: LabItem): ManualSection[] {
  const isRoom = item.kind === "room";

  return [
    {
      title: isRoom ? "Access and setup" : "Pick-up and setup",
      items: isRoom
        ? [
            "Arrive at the start of your booking and include setup time in your slot.",
            "Bring your access card and switch on only the equipment you need.",
            "Run a short signal check before the participant arrives.",
            "Keep the door closed during recordings and sessions.",
          ]
        : [
            "Collect the equipment from its listed location and check that every part is complete.",
            "Use the supplied cables and adapters; do not remove fixed cabling.",
            "Test the equipment briefly before your session starts.",
            "Keep the equipment within the area covered by your booking.",
          ],
    },
    {
      title: "During your session",
      items: isRoom
        ? [
            "Keep the space tidy and leave food and drinks outside the lab.",
            "Only use equipment you have been trained on.",
            "Leave enough time to save data and reset the setup.",
          ]
        : [
            "Handle the equipment carefully and follow the setup notes in the lab.",
            "Do not change fixed mounts or camera positions without lab staff.",
            "Keep cables clear of walkways and moving participants.",
          ],
    },
    {
      title: "Before you leave",
      items: [
        "Power everything down and leave the space as you found it.",
        "Return the equipment to the same location and connect chargers where provided.",
        "Report damage or missing parts with the Request help button.",
      ],
    },
  ];
}

export function ManualDialog({
  item,
  onClose,
}: {
  item: LabItem;
  onClose: () => void;
}) {
  const sections = getManualSections(item);

  return (
    <Modal
      title={`${item.name} manual`}
      description={`A quick guide for using this ${item.kind} safely.`}
      onClose={onClose}
      footer={
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={onClose}
        >
          Close manual
        </Button>
      }
    >
      <div className="rounded-xl border border-accent/15 bg-accent/[0.06] p-4">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Good to know
        </p>
        <p className="mt-2 text-sm leading-6 text-mist">{item.tip}</p>
      </div>

      <div className="mt-6 space-y-6">
        {sections.map((section) => (
          <section key={section.title}>
            <h3 className="text-sm font-semibold text-fg">{section.title}</h3>
            <ul className="mt-2.5 space-y-2.5">
              {section.items.map((entry) => (
                <li key={entry} className="flex gap-2.5 text-sm leading-6 text-muted">
                  <span
                    className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/65"
                    aria-hidden="true"
                  />
                  <span>{entry}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
