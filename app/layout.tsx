import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/components/auth-provider";
import { BookingsProvider } from "@/components/bookings-provider";
import { LocationsProvider } from "@/components/locations-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Lab booking · LabApp",
    template: "%s · LabApp",
  },
  description:
    "Book rooms, VR equipment and EEG hardware in the shared lab. Check availability, read manuals and manage your reservations.",
  applicationName: "LabApp",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#131518",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full`}>
      <body className="min-h-dvh font-sans text-fg antialiased">
        <AuthProvider>
          <LocationsProvider>
            <BookingsProvider>
              <AppShell>{children}</AppShell>
            </BookingsProvider>
          </LocationsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
