import { Suspense } from "react";
import type { Metadata } from "next";
import { QueueTrackingView } from "@/components/pages/queue-tracking-view";

export const metadata: Metadata = {
  title: "Queue Status",
};

async function QueueTrackingContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <QueueTrackingView token={token} />;
}

export default function QueueTrackingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <QueueTrackingContent params={params} />
    </Suspense>
  );
}
