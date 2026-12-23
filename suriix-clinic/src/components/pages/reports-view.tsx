"use client";

import { useState } from "react";
import { FileBarChart2, Download } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { useApp } from "@/providers/app-providers";

export function ReportsView() {
  const { dict } = useApp();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.reports.title}
        subtitle={dict.reports.subtitle}
        badge={dict.brand.demoTag}
      />

      <EmptyNotice
        title={dict.brand.phaseTag}
        description={dict.reports.phaseNotice}
      />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs text-ink-secondary"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-medium text-accent-ink hover:underline"
          >
            {dict.topbar.markAllRead}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {dict.reports.items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong sm:p-6"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-raised text-accent-ink">
                  <FileBarChart2 className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </span>
                <span className="rounded-md border border-line bg-surface-raised px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                  {item.category}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="text-base font-medium text-ink">{item.title}</h2>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {item.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <span className="font-mono text-xs text-ink-muted">
                <bdi dir="ltr">{item.id}</bdi> · {item.updated}
              </span>
              <button
                type="button"
                onClick={() => setNotice(dict.common.demoOnlyAction)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-raised px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-accent-border hover:text-accent-ink"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{dict.reports.exportPlaceholder}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
