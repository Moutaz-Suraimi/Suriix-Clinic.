import { createHash, randomBytes } from "crypto";

export type QueueStatusValue =
  | "WAITING"
  | "ALMOST_READY"
  | "CALLED"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED";

/**
 * Generates a cryptographically strong, unguessable tracking token (256-bit entropy).
 */
export function generateQueueToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * SHA-256 hash stored in DB. Raw tokens are NEVER persisted.
 */
export function hashQueueToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Formats a sequential daily ticket number for display (e.g. Q-001).
 */
export function formatTicketCode(ticketNumber: number): string {
  return `Q-${String(ticketNumber).padStart(3, "0")}`;
}

/**
 * Builds a UTC YYYY-MM-DD queue date bucket.
 */
export function getQueueDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Builds a safe WhatsApp share link containing ONLY the ticket code and tracking URL.
 * Zero patient names or medical details are included.
 */
export function buildSafeWhatsAppQueueUrl(params: {
  ticketCode: string;
  trackingUrl: string;
  locale: "ar" | "en";
}): string {
  const text =
    params.locale === "ar"
      ? `رقم الانتظار الخاص بك: ${params.ticketCode}\nيمكنك متابعة حالة دورك مباشرة عبر الرابط الآمن:\n${params.trackingUrl}`
      : `Your waiting ticket number: ${params.ticketCode}\nTrack your turn status safely here:\n${params.trackingUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
