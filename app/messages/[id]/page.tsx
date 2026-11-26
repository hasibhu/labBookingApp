import type { Metadata } from "next";
import { RequestThreadView } from "@/components/request-thread-view";

// The conversation is entirely id-specific; there is no useful URL-independent
// shell to prefetch for every thread.
export const instant = false;

export const metadata: Metadata = {
  title: "Request thread",
};

export default async function MessageThreadPage({
  params,
}: PageProps<"/messages/[id]">) {
  const { id } = await params;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
      <RequestThreadView id={id} />
    </div>
  );
}
