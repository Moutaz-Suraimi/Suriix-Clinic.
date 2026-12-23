import type { Metadata } from "next";
import { AdminRequestsView } from "@/components/admin/admin-requests-view";

export const metadata: Metadata = { title: "Clinic Requests" };

export default function AdminRequestsPage() {
  return <AdminRequestsView />;
}
