import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { allItems, getItemById } from "@/lib/lab-data";

// The form only makes sense for the resolved item, so allow the route to block
// rather than prefetching an empty shell for every item link.
export const instant = false;

export function generateStaticParams() {
  return allItems.map((item) => ({ id: item.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/book/[id]/book">): Promise<Metadata> {
  const { id } = await params;
  const item = getItemById(id);

  if (!item) {
    return { title: "Not found" };
  }

  return {
    title: `Book ${item.name}`,
  };
}

export default async function BookingPage({
  params,
}: PageProps<"/book/[id]/book">) {
  const { id } = await params;
  const item = getItemById(id);

  if (!item) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
      <BookingForm item={item} />
    </div>
  );
}
