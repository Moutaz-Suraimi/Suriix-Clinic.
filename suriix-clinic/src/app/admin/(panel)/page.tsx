import type { Metadata } from "next";
import { AdminOverviewView } from "@/components/admin/admin-overview-view";

export const metadata: Metadata = {
  title: "Admin Overview",
  robots: { index: false, follow: false },
};

export default function AdminHomePage() {
  return <AdminOverviewView />;
}
