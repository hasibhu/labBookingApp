# LabApp — lab booking

A frontend-only lab booking app built with Next.js, React and Tailwind CSS. It is based on the supplied mobile screenshots and requirements in `req.txt`.

## What's included

- **Make booking** tab with all rooms and equipment from the screenshots.
- Item detail pages with live "Free now" availability, a manual dialog and a problem report form.
- A booking flow with weekday selection, start/end time slots, conflict detection, validation and a confirmation toast.
- **Current booking** tab with upcoming, in-progress and past reservations, plus cancellation.
- Dark, mobile-first design that adapts to desktop.
- Bookings and problem reports persist in `localStorage` — no backend required yet.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/book` |
| `/book` | Make booking: rooms and equipment |
| `/book/[id]` | Room or equipment detail |
| `/book/[id]/book` | Booking form |
| `/current` | Current bookings and history |

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

## Data and demo behaviour

- Rooms and equipment live in `lib/lab-data.ts`.
- The first visit seeds a few example bookings so the Current booking tab is populated. Seed data is generated relative to the current weekday.
- Bookings use the browser's local timezone and are stored under `labapp:bookings:v1`.
- Problem reports are stored under `labapp:reports:v1`.
- Clearing site data resets everything to the seed state.

## Backend integration

The UI talks to a small store layer in `lib/bookings-store.ts`. To connect a real backend later, replace the functions in that file (`getBookingsSnapshot`/`subscribeToBookings` can remain or be adapted, `addBooking` and `cancelBooking` become API calls) and keep the `Booking` types in `lib/types.ts`. The form and pages do not need to change.

Demo sysadmin names that were not visible in the screenshots are placeholders.
# labBookingApp
