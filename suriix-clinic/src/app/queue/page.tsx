import type { Metadata } from "next";
import { QueueView } from "@/components/pages/queue-view";

export const metadata: Metadata = {
  title: "Waiting Queue",
};

export default function QueuePage() {
  return <QueueView />;
}
