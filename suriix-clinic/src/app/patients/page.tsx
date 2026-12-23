import type { Metadata } from "next";
import { PatientsView } from "@/components/pages/patients-view";

export const metadata: Metadata = {
  title: "Patients",
};

export default function PatientsPage() {
  return <PatientsView />;
}
