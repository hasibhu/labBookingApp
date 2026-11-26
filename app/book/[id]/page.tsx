import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemDetail } from "@/components/item-detail";
import { allItems } from "@/lib/lab-data";
import { findItem } from "@/lib/server/catalog";

// The page is entirely item-specific, so there is no useful URL-independent
// shell to prefetch. Opt out of instant navigation validation instead of
// streaming a skeleton for data that is already known at build time.
export const instant = false;

export function generateStaticParams() {
  return allItems.map((item) => ({ id: item.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/book/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = await findItem(id);

  if (!item) {
    return { title: "Not found" };
  }

  return {
    title: item.name,
    description: item.description,
  };
}

export default async function ItemPage({ params }: PageProps<"/book/[id]">) {
  const { id } = await params;
  const item = await findItem(id);

  if (!item) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
      <ItemDetail item={item} />
    </div>
  );
}
