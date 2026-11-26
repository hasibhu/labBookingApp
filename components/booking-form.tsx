"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ChevronDown } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useBookings } from "@/components/bookings-provider";
import { BackLink } from "@/components/back-link";
import { useLocations } from "@/components/locations-provider";
import { SetupNotice, SignInPrompt } from "@/components/auth-notice";
import { Button } from "@/components/ui/button";
import {
  Field,
  selectClass,
  textareaClass,
} from "@/components/ui/field";
import {
  formatDay,
  getDurationLabel,
  getEarliestStartMinutes,
  getEndOptionsForDate,
  getStartOptionsForDate,
  getUpcomingWeekdays,
  timeToMinutes,
  toISODate,
} from "@/lib/booking-utils";
import { cn } from "@/lib/cn";
import { ApiClientError, errorMessage } from "@/lib/client-api";
import { useCatalog } from "@/lib/use-catalog";
import type { Equipment, LabItem, Room } from "@/lib/types";
import {
  type BusySlot,
  useItemAvailability,
} from "@/lib/use-item-availability";
import { useNow } from "@/lib/use-now";

type FormValues = {
  experiment: string;
};

type FormErrors = Partial<Record<keyof FormValues | "time" | "companion", string>>;

/** One existing booking that clashes with the selected time. */
type ConflictEntry = {
  start: string;
  end: string;
  busy: Array<"room" | "equipment">;
  roomName?: string;
  equipmentName?: string;
  bookedBy?: string;
};

type ServerConflictDetails = {
  start: string;
  end: string;
  busy: Array<"room" | "equipment">;
  roomName: string;
  equipmentName: string;
  bookedBy: string;
};

export function BookingForm({ item }: { item: LabItem }) {
  const router = useRouter();
  const now = useNow();
  const { user, loading: authLoading, backendAvailable, setupIssue } = useAuth();
  const { getLocation } = useLocations();
  const { ready, addBooking, showToast } = useBookings();
  const catalog = useCatalog();

  const companions: LabItem[] =
    item.kind === "room" ? catalog.equipment : catalog.rooms;
  const companionLabel = item.kind === "room" ? "Equipment" : "Room";

  const [companionId, setCompanionId] = useState("");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [values, setValues] = useState<FormValues>({ experiment: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  /** Set when the user's chosen time clashes; cleared on the next selection. */
  const [notice, setNotice] = useState<ConflictEntry[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const companion = companions.find((option) => option.id === companionId);
  const room: Room | LabItem | undefined =
    item.kind === "room" ? item : companion;
  const equipmentItem: Equipment | LabItem | undefined =
    item.kind === "equipment" ? item : companion;
  const availabilityIds = companion ? [item.id, companion.id] : [item.id];

  const days = useMemo(
    () => (now ? getUpcomingWeekdays(6, now) : []),
    [now],
  );
  const dayDates = useMemo(() => days.map((day) => day.iso), [days]);
  const {
    busyByDate,
    ready: availabilityReady,
    error: availabilityError,
    refresh: refreshAvailability,
  } = useItemAvailability(availabilityIds, dayDates);

  const defaultDay = useMemo(() => {
    if (!now) {
      return "";
    }

    const firstWithSlots = days.find(
      (day) => getStartOptionsForDate(day.iso, now).length > 0,
    );
    return firstWithSlots?.iso ?? days[0]?.iso ?? "";
  }, [days, now]);

  const activeDay = selectedDay ?? defaultDay;
  const startOptions =
    now && activeDay ? getStartOptionsForDate(activeDay, now) : [];
  const endOptions = getEndOptionsForDate(start);
  const activeBusy: BusySlot[] = activeDay ? (busyByDate[activeDay] ?? []) : [];
  const liveEntries =
    availabilityReady && activeDay && start && end && (room || equipmentItem)
      ? findClashes(activeBusy, start, end, room, equipmentItem)
      : [];
  const shownEntries = notice ?? liveEntries;
  const duration = start && end ? getDurationLabel(start, end) : "";
  const noSlotsLeft = Boolean(now && activeDay && startOptions.length === 0);
  const loading = !now || !ready || !availabilityReady || !catalog.ready;
  const profilePhone = user?.phone?.trim() ?? "";
  const formIsIncomplete =
    !activeDay ||
    !start ||
    !end ||
    !values.experiment.trim() ||
    !profilePhone;

  function clearError(key: keyof FormErrors) {
    setErrors((previous) => {
      if (!previous[key]) {
        return previous;
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function handleCompanionChange(value: string) {
    setCompanionId(value);
    setNotice(null);
    clearError("companion");
    clearError("time");
  }

  function handleDayChange(isoDate: string) {
    setSelectedDay(isoDate);
    setStart("");
    setEnd("");
    setNotice(null);
    clearError("time");
  }

  function handleStartChange(value: string) {
    setStart(value);
    if (end && timeToMinutes(end) <= timeToMinutes(value)) {
      setEnd("");
    }
    setNotice(null);
    clearError("time");
  }

  function handleEndChange(value: string) {
    const clashes =
      start && timeToMinutes(value) > timeToMinutes(start)
        ? findClashes(activeBusy, start, value, room, equipmentItem)
        : [];

    if (clashes.length > 0) {
      setNotice(clashes);
      setStart("");
      setEnd("");
      clearError("time");
      return;
    }

    setEnd(value);
    setNotice(null);
    clearError("time");
  }

  function updateValue(field: keyof FormValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearError(field);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittedRef.current || submitting || !user) {
      return;
    }

    const nextErrors: FormErrors = {};

    // Companion is optional; only validate when chosen.
    if (!activeDay) {
      nextErrors.time = "Choose a day for your booking.";
    }
    if (!start || !end) {
      nextErrors.time = "Choose a start and end time.";
    } else if (timeToMinutes(end) <= timeToMinutes(start)) {
      nextErrors.time = "End time must be after the start time.";
    } else if (
      now &&
      activeDay === toISODate(now) &&
      timeToMinutes(start) < getEarliestStartMinutes(now)
    ) {
      nextErrors.time = "Choose a time in the future.";
    } else if (liveEntries.length > 0) {
      nextErrors.time = "That time is already booked. Choose another time.";
    }

    if (!profilePhone) {
      nextErrors.time = nextErrors.time ?? "Your profile has no phone number yet.";
    }
    if (!values.experiment.trim()) {
      nextErrors.experiment = "Describe your experiment.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    submittedRef.current = true;
    setSubmitting(true);

    try {
      await addBooking({
        itemId: item.id,
        itemName: item.name,
        itemKind: item.kind,
        roomId: room?.id ?? "",
        roomName: room?.name ?? "",
        equipmentId: equipmentItem?.id ?? "",
        equipmentName: equipmentItem?.name ?? "",
        date: activeDay,
        start,
        end,
        name: user.name,
        email: user.email,
        phone: profilePhone,
        experiment: values.experiment.trim(),
      });

      showToast(`Booking confirmed for ${formatDay(activeDay)}.`);
      router.push("/current");
    } catch (error) {
      submittedRef.current = false;
      setSubmitting(false);

      const details =
        error instanceof ApiClientError && error.code === "booking_conflict"
          ? toServerConflict(error.details)
          : null;

      if (details) {
        setNotice([details]);
        setStart("");
        setEnd("");
        clearError("time");
      } else {
        setErrors({ time: errorMessage(error) });
      }
      refreshAvailability();
    }
  }

  if (authLoading) {
    return (
      <div>
        <BackLink href={`/book/${item.id}`} label="Back" />
        <BookingFormSkeleton />
      </div>
    );
  }

  return (
    <div>
      <BackLink href={`/book/${item.id}`} label="Back" />

      <h1 className="text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] text-fg sm:text-[2.3rem]">
        Book {item.name}
      </h1>

      {!backendAvailable ? (
        <div className="mt-7 space-y-4">
          <SetupNotice message={setupIssue} />
          <p className="text-sm leading-6 text-muted">
            Bookings are made with a lab account, so the lab database has to be
            connected first.
          </p>
        </div>
      ) : !user ? (
        <div className="mt-7">
          <SignInPrompt
            title="Sign in to book"
            description="Bookings are linked to your lab profile. Sign in with the username your lab admin gave you."
            nextPath={`/book/${item.id}/book`}
          />
        </div>
      ) : loading ? (
        <BookingFormSkeleton />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-7">
          <div className="space-y-7">
            <section>
              <Field
                label={`${companionLabel} (optional)`}
                htmlFor="booking-companion"
                error={errors.companion}
                hint={
                  item.kind === "room"
                    ? "Every room booking also reserves one piece of equipment."
                    : "Every equipment booking also reserves the room it is used in."
                }
              >
                <div className="relative">
                  <select
                    id="booking-companion"
                    value={companionId}
                    onChange={(event) =>
                      handleCompanionChange(event.target.value)
                    }
                    aria-invalid={errors.companion ? true : undefined}
                    className={cn(
                      selectClass(Boolean(errors.companion)),
                      !companionId && "text-muted",
                    )}
                  >
                    <option value="" disabled>
                      Choose {companionLabel.toLowerCase()}
                    </option>
                    {companions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.kind === "equipment"
                          ? `${option.name} · ${getLocation(option)}`
                          : option.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                </div>
              </Field>
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-[15px] font-medium text-fg">Day</span>
                <span className="text-xs text-faint">Weekdays</span>
              </div>
              <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {days.map((day) => {
                  const selected = day.iso === activeDay;
                  const dayCount = busyByDate[day.iso]?.length ?? 0;

                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => handleDayChange(day.iso)}
                      aria-pressed={selected}
                      aria-label={`${day.label}, ${
                        dayCount === 0 ? "free" : `${dayCount} booked`
                      }`}
                      className={cn(
                        "flex min-w-[92px] snap-start flex-col items-center rounded-xl border px-2 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                        selected
                          ? "border-accent bg-accent/[0.07]"
                          : "border-line bg-surface/55 hover:border-line-strong hover:bg-surface-raised/70",
                      )}
                    >
                      <span className="text-[14px] font-medium leading-5 text-fg">
                        {day.label}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 text-[11px] leading-4",
                          dayCount === 0 ? "text-muted" : "text-warn",
                        )}
                      >
                        {!companion
                          ? "pick a room"
                          : dayCount === 0
                            ? "free"
                            : `${dayCount} booked`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="grid grid-cols-2 gap-3">
                <Field label="From" htmlFor="booking-start">
                  <div className="relative">
                    <select
                      id="booking-start"
                      value={start}
                      onChange={(event) =>
                        handleStartChange(event.target.value)
                      }
                      disabled={startOptions.length === 0}
                      aria-invalid={errors.time ? true : undefined}
                      aria-describedby={
                        errors.time ? "booking-time-error" : undefined
                      }
                      className={cn(
                        selectClass(Boolean(errors.time)),
                        !start && "text-muted",
                      )}
                    >
                      <option value="" disabled>
                        Start
                      </option>
                      {startOptions.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                  </div>
                </Field>

                <Field label="Until" htmlFor="booking-end">
                  <div className="relative">
                    <select
                      id="booking-end"
                      value={end}
                      onChange={(event) => handleEndChange(event.target.value)}
                      disabled={!start || endOptions.length === 0}
                      aria-invalid={errors.time ? true : undefined}
                      aria-describedby={
                        errors.time ? "booking-time-error" : undefined
                      }
                      className={cn(
                        selectClass(Boolean(errors.time)),
                        !end && "text-muted",
                      )}
                    >
                      <option value="" disabled>
                        End
                      </option>
                      {endOptions.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                  </div>
                </Field>
              </div>

              {noSlotsLeft ? (
                <p className="mt-3 rounded-xl border border-warn/20 bg-warn-bg px-3.5 py-2.5 text-[13px] leading-5 text-warn">
                  No time slots are left today. Choose another day.
                </p>
              ) : null}

              {shownEntries.length > 0 ? (
                <ConflictNotice
                  day={activeDay}
                  entries={shownEntries}
                  roomName={room?.name}
                  equipmentName={equipmentItem?.name}
                />
              ) : null}

              {errors.time ? (
                <p
                  id="booking-time-error"
                  className="mt-2 text-[13px] text-danger"
                >
                  {errors.time}
                </p>
              ) : duration && shownEntries.length === 0 ? (
                <p className="mt-2 text-xs text-faint">Duration: {duration}</p>
              ) : null}

              {availabilityError ? (
                <p className="mt-3 rounded-xl border border-warn/20 bg-warn-bg px-3.5 py-2.5 text-[13px] leading-5 text-warn">
                  Could not refresh live availability: {availabilityError}
                </p>
              ) : null}
            </section>

            <ProfileDetails name={user.name} email={user.email} phone={profilePhone} />

            <Field
              label="Experiment"
              htmlFor="booking-experiment"
              error={errors.experiment}
            >
              <textarea
                id="booking-experiment"
                name="experiment"
                value={values.experiment}
                onChange={(event) =>
                  updateValue("experiment", event.target.value)
                }
                placeholder="Short description of what you are running"
                className={textareaClass(Boolean(errors.experiment))}
                aria-invalid={errors.experiment ? true : undefined}
                aria-describedby={
                  errors.experiment ? "booking-experiment-error" : undefined
                }
              />
            </Field>
          </div>

          <div className="mt-7">
            {room && equipmentItem ? (
              <p className="text-sm leading-6 text-muted">
                This reserves <span className="text-mist">{room.name}</span>{" "}
                and <span className="text-mist">{equipmentItem.name}</span>{" "}
                for the same time.
              </p>
            ) : (
              <p className="text-sm leading-6 text-muted">
                Include setup and cleanup time. You can cancel this booking
                from the Current booking tab.
              </p>
            )}
            <p className="mt-1 text-xs leading-5 text-faint">
              Saved to the lab database as {user.name}.
            </p>

            <Button
              type="submit"
              size="lg"
              className="mt-5 w-full"
              disabled={
                submitting ||
                formIsIncomplete ||
                shownEntries.length > 0 ||
                noSlotsLeft
              }
            >
              {submitting ? "Booking…" : "Book"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Existing bookings that overlap the chosen slot, with which item is taken. */
function findClashes(
  slots: BusySlot[],
  start: string,
  end: string,
  room: LabItem | undefined,
  equipmentItem: LabItem | undefined,
): ConflictEntry[] {
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);

  return slots
    .filter(
      (slot) =>
        timeToMinutes(slot.start) < endMinutes &&
        timeToMinutes(slot.end) > startMinutes,
    )
    .map((slot) => {
      const busy: Array<"room" | "equipment"> = [];
      if (room && slot.roomId === room.id) {
        busy.push("room");
      }
      if (equipmentItem && slot.equipmentId === equipmentItem.id) {
        busy.push("equipment");
      }

      return {
        start: slot.start,
        end: slot.end,
        busy: busy.length > 0 ? busy : ["room", "equipment"],
        roomName: slot.roomName,
        equipmentName: slot.equipmentName,
        bookedBy: slot.bookedBy,
      };
    });
}

function toServerConflict(
  details: Record<string, unknown> | undefined,
): ConflictEntry | null {
  const conflict = details?.conflict as Partial<ServerConflictDetails> | undefined;
  if (!conflict || typeof conflict.start !== "string" || typeof conflict.end !== "string") {
    return null;
  }

  return {
    start: conflict.start,
    end: conflict.end,
    busy: conflict.busy ?? ["room", "equipment"],
    roomName: conflict.roomName,
    equipmentName: conflict.equipmentName,
    bookedBy: conflict.bookedBy,
  };
}

function ConflictNotice({
  day,
  entries,
  roomName,
  equipmentName,
}: {
  day: string;
  entries: ConflictEntry[];
  roomName?: string;
  equipmentName?: string;
}) {
  return (
    <div
      role="alert"
      className="mt-3 rounded-2xl border border-warn/25 bg-warn-bg px-4 py-3.5 text-[13px] leading-5 text-warn"
    >
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Already booked on {formatDay(day)}
      </p>

      <ul className="mt-2.5 space-y-2.5">
        {entries.map((entry, index) => {
          const taken = entry.busy.map((item) =>
            item === "room"
              ? (entry.roomName ?? roomName ?? "Room")
              : (entry.equipmentName ?? equipmentName ?? "Equipment"),
          );

          return (
            <li
              key={`${entry.start}-${entry.end}-${index}`}
              className="rounded-xl border border-warn/15 bg-canvas/40 px-3 py-2.5 text-mist"
            >
              <p className="font-medium text-fg">
                {taken.join(" and ")}{" "}
                <span className="font-normal text-mist">
                  {entry.busy.length > 1 ? "are" : "is"} booked
                </span>
              </p>
              <p className="mt-0.5 text-muted">
                {entry.start} – {entry.end}
                {entry.bookedBy ? ` · booked by ${entry.bookedBy}` : ""}
              </p>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 font-medium text-warn">
        Please choose another time.
      </p>
    </div>
  );
}

function ProfileDetails({
  name,
  email,
  phone,
}: {
  name: string;
  email: string;
  phone: string;
}) {
  const rows: Array<{ label: string; value: string }> = [
    { label: "Name", value: name },
    { label: "Email", value: email },
    { label: "Phone number", value: phone },
  ];

  return (
    <section>
      <p className="text-[15px] font-medium text-fg">Your details</p>
      <p className="mt-1 text-xs leading-5 text-faint">
        From your lab profile. Ask a lab admin if something needs changing.
      </p>

      <dl className="mt-3 divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/80 bg-surface/55">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 px-4 py-3"
          >
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd
              className={cn(
                "min-w-0 truncate text-sm",
                row.value ? "text-fg" : "text-warn",
              )}
            >
              {row.value || "Not set"}
            </dd>
          </div>
        ))}
      </dl>

      {!phone ? (
        <p className="mt-2 text-[13px] text-warn">
          Your profile has no phone number, so you cannot book yet. Ask a lab
          admin to add one.
        </p>
      ) : null}
    </section>
  );
}

function BookingFormSkeleton() {
  return (
    <div
      className="mt-7 animate-pulse"
      aria-busy="true"
      aria-label="Loading booking form"
    >
      <div className="space-y-7">
        <div className="h-[84px] rounded-xl border border-line/60 bg-surface/50" />

        <div>
          <div className="mb-3 h-4 w-10 rounded bg-surface-raised" />
          <div className="no-scrollbar flex gap-2 overflow-hidden">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-[62px] min-w-[92px] rounded-xl border border-line/60 bg-surface/50"
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((item) => (
            <div key={item}>
              <div className="mb-2 h-4 w-12 rounded bg-surface-raised" />
              <div className="h-[52px] rounded-xl border border-line/60 bg-surface/50" />
            </div>
          ))}
        </div>

        <div className="h-[150px] rounded-2xl border border-line/60 bg-surface/50" />
        <div className="h-[104px] rounded-xl border border-line/60 bg-surface/50" />
        <div className="h-14 rounded-2xl bg-surface-raised/70" />
      </div>
    </div>
  );
}
