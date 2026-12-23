import { randomBytes } from "crypto";

/**
 * Generates a unique, human-readable prescription reference number.
 * Example: RX-20261222-A7F3C9
 */
export function generatePrescriptionReference(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `RX-${year}${month}${day}-${suffix}`;
}

/**
 * Builds a safe client-side WhatsApp share link containing ONLY non-sensitive
 * metadata (clinic name, reference number, and date) — never diagnosis or drug details.
 * Note: This opens WhatsApp manually; it does NOT claim automated WhatsApp Business API integration.
 */
export function buildSafeWhatsAppPrescriptionUrl(params: {
  phone?: string;
  clinicName: string;
  referenceNumber: string;
  date: string;
  locale: "ar" | "en";
}): string {
  const cleanPhone = (params.phone ?? "").replace(/[^\d]/g, "");
  const message =
    params.locale === "ar"
      ? `مرحباً، تم إصدار وصفة طبية إلكترونية من ${params.clinicName}.\nالرقم المرجعي: ${params.referenceNumber}\nالتاريخ: ${params.date}\nيرجى استلام النسخة المطبوعة أو ملف PDF من العيادة.`
      : `Hello, an electronic prescription has been issued by ${params.clinicName}.\nReference: ${params.referenceNumber}\nDate: ${params.date}\nPlease collect the printed or PDF copy from the clinic.`;

  const base = cleanPhone ? `https://wa.me/${cleanPhone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}
