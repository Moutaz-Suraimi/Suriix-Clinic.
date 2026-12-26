"use client";

import { useMemo, useState } from "react";
import {
  Search,
  CheckCircle2,
  Clock3,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
import {
  DEMO_INVOICES,
  DEMO_KPI_VALUES,
  type DemoInvoice,
} from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { PrintableRecordButton } from "@/components/print/printable-record-button";

const statusTone: Record<DemoInvoice["status"], BadgeTone> = {
  paid: "positive",
  pending: "warning",
  overdue: "danger",
};

export function BillingView() {
  const { locale, dict, globalSearch } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DemoInvoice["status"]>("all");

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return DEMO_INVOICES.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!query) return true;
      return (
        row.id.toLowerCase().includes(query) ||
        row.accountCode.toLowerCase().includes(query)
      );
    });
  }, [query, statusFilter]);

  const columns: Array<DataTableColumn<DemoInvoice>> = [
    {
      key: "id",
      header: dict.billing.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.id}</bdi>
        </span>
      ),
    },
    {
      key: "account",
      header: dict.billing.columns.account,
      render: (row) => (
        <span className="font-mono text-xs text-ink">
          <bdi dir="ltr">{row.accountCode}</bdi>
        </span>
      ),
    },
    {
      key: "date",
      header: dict.billing.columns.date,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.date}</bdi>
        </span>
      ),
    },
    {
      key: "amount",
      header: dict.billing.columns.amount,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs font-medium text-ink">
          <bdi dir="ltr">{formatCurrency(row.amount, locale)}</bdi>
        </span>
      ),
    },
    {
      key: "print",
      header: locale === "ar" ? "طباعة" : "Print",
      align: "end",
      render: (row) => (
        <PrintableRecordButton
          compact
          locale={locale}
          title={locale === "ar" ? "كشف فاتورة تجريبية" : "Demo invoice statement"}
          reference={row.id}
          patientName={row.accountCode}
          fields={[
            { label: locale === "ar" ? "رقم الفاتورة" : "Invoice number", value: row.id },
            { label: locale === "ar" ? "رقم الحساب" : "Account", value: row.accountCode },
            { label: locale === "ar" ? "التاريخ" : "Date", value: row.date },
            { label: locale === "ar" ? "المبلغ" : "Amount", value: formatCurrency(row.amount, locale) },
            { label: locale === "ar" ? "حالة السداد" : "Payment status", value: dict.statuses[row.status] },
          ]}
        />
      ),
    },
    {
      key: "status",
      header: dict.billing.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge label={dict.statuses[row.status]} tone={statusTone[row.status]} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.billing.title}
        subtitle={dict.billing.subtitle}
        badge={dict.brand.demoTag}
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={dict.billing.stats.collected}
          value={formatCurrency(DEMO_KPI_VALUES.billingCollected, locale)}
          delta={dict.common.currencyNote}
          demoTag="Demo"
          icon={CheckCircle2}
          accent
        />
        <StatCard
          label={dict.billing.stats.pending}
          value={formatCurrency(DEMO_KPI_VALUES.billingPending, locale)}
          delta={dict.common.currencyNote}
          demoTag="Demo"
          icon={Clock3}
        />
        <StatCard
          label={dict.billing.stats.invoices}
          value={formatNumber(DEMO_KPI_VALUES.billingInvoices, locale)}
          demoTag="Demo"
          icon={ReceiptText}
        />
        <StatCard
          label={dict.billing.stats.average}
          value={formatCurrency(DEMO_KPI_VALUES.billingAverage, locale)}
          demoTag="Demo"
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
              setStatusFilter(event.target.value as "all" | DemoInvoice["status"])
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
            {filtered.length} {dict.common.records}
          </span>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        emptyMessage={dict.common.noResults}
      />
    </div>
  );
}
