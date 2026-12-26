"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";

type PrintField = { label: string; value: string };

type ClinicBrand = {
  nameAr?: string;
  nameEn?: string | null;
  addressAr?: string | null;
  addressEn?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
};

interface PrintableRecordButtonProps {
  title: string;
  reference: string;
  patientName?: string;
  fields: PrintField[];
  locale: "ar" | "en";
  compact?: boolean;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function PrintableRecordButton({
  title,
  reference,
  patientName,
  fields,
  locale,
  compact = false,
}: PrintableRecordButtonProps) {
  const [clinic, setClinic] = useState<ClinicBrand | null>(null);
  const isAr = locale === "ar";

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/context", { credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data?.clinic) setClinic(data.clinic as ClinicBrand);
      })
      .catch(() => {
        // Printing remains available with a neutral clinic header if profile loading fails.
      });
    return () => {
      active = false;
    };
  }, []);

  function handlePrint() {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.alert(isAr ? "يرجى السماح بالنوافذ المنبثقة لإكمال الطباعة." : "Allow pop-ups to continue printing.");
      return;
    }

    const clinicName = isAr
      ? clinic?.nameAr || "اسم العيادة"
      : clinic?.nameEn || clinic?.nameAr || "Clinic name";
    const address = isAr ? clinic?.addressAr : clinic?.addressEn;
    const rows = fields
      .map(
        (field) => `<tr><th>${escapeHtml(field.label)}</th><td>${escapeHtml(field.value || "—")}</td></tr>`
      )
      .join("");
    const logo = clinic?.logoUrl
      ? `<img class="logo" src="${escapeHtml(clinic.logoUrl)}" alt="">`
      : "";
    const direction = isAr ? "rtl" : "ltr";
    const issuedAt = new Intl.DateTimeFormat(isAr ? "ar" : "en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date());

    printWindow.document.write(`<!doctype html>
<html lang="${locale}" dir="${direction}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)} - ${escapeHtml(reference)}</title>
<style>
*{box-sizing:border-box}body{font-family:Arial,"Tahoma",sans-serif;color:#171717;margin:0;padding:32px;line-height:1.65}
header{display:flex;align-items:center;gap:16px;border-bottom:2px solid #3A015E;padding-bottom:18px;margin-bottom:28px}
.logo{width:76px;height:76px;object-fit:contain}h1{font-size:22px;margin:0 0 4px;color:#24003f}header p,.muted{margin:0;color:#666;font-size:12px}
h2{font-size:20px;margin:0 0 8px}.meta{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 20px;font-size:12px;color:#555}
table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #ddd;padding:11px 12px;text-align:start;vertical-align:top;font-size:13px}
th{width:34%;background:#f5f2f8;font-weight:600}.patient{font-weight:600;margin:0 0 8px}
footer{margin-top:42px;padding-top:12px;border-top:1px solid #ddd;color:#777;font-size:11px;text-align:center}
@page{size:A4;margin:14mm}@media print{body{padding:0}}
</style>
</head>
<body>
<header>${logo}<div><h1>${escapeHtml(clinicName)}</h1>
<p>${escapeHtml(address || "")}${clinic?.phone ? " · " + escapeHtml(clinic.phone) : ""}${clinic?.email ? " · " + escapeHtml(clinic.email) : ""}</p></div></header>
<main><h2>${escapeHtml(title)}</h2>
<p class="meta"><span>${isAr ? "رقم المستند" : "Document reference"}: ${escapeHtml(reference)}</span><span>${isAr ? "تاريخ الإصدار" : "Issued"}: ${escapeHtml(issuedAt)}</span></p>
${patientName ? `<p class="patient">${isAr ? "اسم المريض" : "Patient"}: ${escapeHtml(patientName)}</p>` : ""}
<table><tbody>${rows}</tbody></table></main>
<footer>${isAr ? "نسخة مطبوعة من نظام إدارة العيادات Suriix Clinic" : "Printed from Suriix Clinic management system"}</footer>
<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},250);});</script>
</body></html>`);
    printWindow.document.close();
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      title={isAr ? "طباعة المستند أو حفظه PDF" : "Print document or save as PDF"}
      aria-label={isAr ? `طباعة ${title}` : `Print ${title}`}
      className={compact
        ? "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent-border hover:text-accent-ink"
        : "inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface-raised px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent-border hover:text-accent-ink"}
    >
      <Printer className="h-4 w-4" strokeWidth={1.6} />
      <span>{isAr ? "طباعة" : "Print"}</span>
    </button>
  );
}
