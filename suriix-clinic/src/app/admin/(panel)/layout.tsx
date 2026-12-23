import type { ReactNode } from "react";
import { requirePageSuperAdmin } from "@/lib/auth/guards";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const session = await requirePageSuperAdmin();
  return <AdminShell adminName={session.user.fullName}>{children}</AdminShell>;
}
