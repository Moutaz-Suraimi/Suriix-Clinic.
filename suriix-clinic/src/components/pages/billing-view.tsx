"use client";

import { useState } from "react";
import {
  Search,
  CheckCircle2,
  Clock3,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { useApp } from "@/providers/app-providers";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface InvoiceRow {
  id: string;
  accountCode: string;
  date: string;
  amount: number;
  status: "paid" | "pending" | "overdue";
}

export function BillingView() {
  const { locale, dict, globalSearch } = useApp();
  const isAr = locale === "ar";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | InvoiceRow["status"]>("all");

  // No real Invoice / Payment tables exist in Prisma schema yet; display honest empty state.
  const rows: InvoiceRow[] = [];
  void search;
  void globalSearch;
  void statusFilter;

  const columns: Array<DataTableColumn<InvoiceRow>> = [
    { key: "id", header: dict.billing.columns.id, render: (row) => row.id },
    { key: "account", header: dict.billing.columns.account, render: (row) => row.accountCode },
    { key: "date", header: dict.billing.columns.date, align: "end", render: (row) => row.date },
    {
      key: "amount",
      header: dict.billing.columns.amount,
      align: "end",
      render: (row) => formatCurrency(row.amount, locale),
    },
    { key: "status", header: dict.billing.columns.status, align: "end", render: (row) => row.status },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.billing.title}
        subtitle={dict.billing.subtitle}
      />

      <EmptyNotice
        title={isAr ? "وحدة الفواتير والمدفوعات غير مفعّلة بعد" : "Billing module not yet activated"}
        description={
          isAr
            ? "تم حذف جميع الأرقام والفواتير التجريبية (Demo). لا توجد جداول فواتير ومدفوعات (Invoice / Payment) في قاعدة البيانات الحالية بعد، وسيتم عرض البيانات الفعلية هنا بمجرد إضافتها."
            : "All demo billing figures and invoices have been removed. Real Invoice/Payment tables are not yet present in the database schema; live data will appear here once added."
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={dict.billing.stats.collected}
          value={formatCurrency(0, locale)}
          icon={CheckCircle2}
          accent
        />
        <StatCard
          label={dict.billing.stats.pending}
          value={formatCurrency(0, locale)}
          icon={Clock3}
        />
        <StatCard
          label={dict.billing.stats.invoices}
          value={formatNumber(0, locale)}
          icon={ReceiptText}
        />
        <StatCard
          label={dict.billing.stats.average}
          value={formatCurrency(0, locale)}
          icon={TrendingUp}
        />
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={dict.billing.searchPlaceholder}
            className="h-9 w-full rounded-xl border border-line bg-surface-raised/70 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent-border focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | InvoiceRow["status"])
            }
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.billing.allStatuses}
          >
            <option value="all">{dict.billing.allStatuses}</option>
            <option value="paid">{dict.statuses.paid}</option>
            <option value="pending">{dict.statuses.pending}</option>
            <option value="overdue">{dict.statuses.overdue}</option>
          </select>

          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            0 {dict.common.records}
          </span>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        emptyMessage={
          isAr
            ? "لا توجد فواتير فعلية مسجلة."
            : "No real invoices recorded."
        }
      />
    </div>
  );
}
