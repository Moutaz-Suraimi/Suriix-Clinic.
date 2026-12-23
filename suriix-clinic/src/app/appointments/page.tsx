import type { Metadata } from "next";
import { AppointmentsView } from "@/components/pages/appointments-view";

export const metadata: Metadata = {
  title: "Appointments",
};

export default function AppointmentsPage() {
  return <AppointmentsView />;
}
