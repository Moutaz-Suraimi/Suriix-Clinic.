import type { Metadata } from "next";
import { BillingView } from "@/components/pages/billing-view";

export const metadata: Metadata = {
  title: "Billing",
};

export default function BillingPage() {
  return <BillingView />;
}
