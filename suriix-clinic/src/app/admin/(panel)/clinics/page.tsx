import type { Metadata } from "next";
import { AdminClinicsView } from "@/components/admin/admin-clinics-view";

export const metadata: Metadata = { title: "Clinics Management" };

export default function AdminClinicsPage() {
  return <AdminClinicsView />;
}
