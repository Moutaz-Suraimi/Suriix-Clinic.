import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import {
  getSuriixWebhookSecret,
  verifySuriixSignature,
  verifySuriixTimestamp,
} from "@/lib/integrations/suriix";
import { checkRateLimit } from "@/lib/integrations/rate-limit";

/**
 * Signed server-to-server query for a previous integration event / idempotency key.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  await connection();

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = checkRateLimit(`suriix-event-status:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, code: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const secret = getSuriixWebhookSecret();
  if (!secret) {
    return NextResponse.json({ ok: false, code: "INTEGRATION_NOT_CONFIGURED" }, { status: 503 });
  }

  const { eventId } = await context.params;
  const timestamp = request.headers.get("x-suriix-timestamp") ?? "";
  const signature = request.headers.get("x-suriix-signature") ?? "";

  const tsCheck = verifySuriixTimestamp(timestamp);
  if (!tsCheck.ok) {
    return NextResponse.json(
      { ok: false, code: "INVALID_TIMESTAMP", error: tsCheck.reason },
      { status: 401 }
    );
  }

  const canonical = `GET:/api/integrations/suriix/events/${eventId}`;
  if (!verifySuriixSignature(timestamp, canonical, signature, secret)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SIGNATURE", error: "HMAC-SHA256 verification failed." },
      { status: 401 }
    );
  }

  const ev = await prisma.integrationInboxEvent.findUnique({
    where: { eventId },
    select: {
      eventId: true,
      eventType: true,
      source: true,
      processingStatus: true,
      result: true,
      receivedAt: true,
      processedAt: true,
      errorMessage: true,
    },
  });

  if (!ev) {
    return NextResponse.json({ ok: false, code: "EVENT_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, event: ev });
}
