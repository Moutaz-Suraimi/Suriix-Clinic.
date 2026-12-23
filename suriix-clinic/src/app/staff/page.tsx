import type { Metadata } from "next";
import { StaffManagementView } from "@/components/pages/staff-management-view";

export const metadata: Metadata = {
  title: "Staff & Permissions",
};

export default function StaffPage() {
  return <StaffManagementView />;
}
