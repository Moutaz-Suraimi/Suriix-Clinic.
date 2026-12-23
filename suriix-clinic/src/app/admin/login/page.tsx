import type { Metadata } from "next";
import { AdminLoginView } from "@/components/auth/admin-login-view";

export const metadata: Metadata = {
  title: "Admin Access",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return <AdminLoginView />;
}
