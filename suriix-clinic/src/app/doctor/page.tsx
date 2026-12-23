import type { Metadata } from "next";
import { DoctorDashboardView } from "@/components/pages/doctor-dashboard-view";

export const metadata: Metadata = {
  title: "Doctor Dashboard",
};

export default function DoctorPage() {
  return <DoctorDashboardView />;
}
