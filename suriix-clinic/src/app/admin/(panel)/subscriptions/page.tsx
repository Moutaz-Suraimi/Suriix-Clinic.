import type { Metadata } from "next";
import { AdminSubscriptionsView } from "@/components/admin/admin-subscriptions-view";

export const metadata: Metadata = { title: "Subscriptions Monitor" };

export default function AdminSubscriptionsPage() {
  return <AdminSubscriptionsView />;
}
