import type { Metadata } from "next";
import { ReceptionDashboardView } from "@/components/pages/reception-dashboard-view";

export const metadata: Metadata = {
  title: "Reception Dashboard",
};

export default function ReceptionPage() {
  return <ReceptionDashboardView />;
}
