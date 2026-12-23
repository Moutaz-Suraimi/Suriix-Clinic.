import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import {
  getSuriixWebhookSecret,
  processSuriixIntegrationEvent,
  suriixEventPayloadSchema,
  verifySuriixSignature,
  verifySuriixTimestamp,
} from "@/lib/integrations/suriix";
import { checkRateLimit } from "@/lib/integrations/rate-limit";

/**
 * Server-to-Server integration receiver for Suriix.com central platform events.
 * Security:
 * - Verifies X-Suriix-Timestamp replay window (±5 min).
 * - Verifies X-Suriix-Signature HMAC-SHA256 over `<timestamp>.<rawBody>`.
 * - Enforces durable idempotency via IntegrationInboxEvent.eventId.
 */
export async function POST(request: Request) {
  const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = checkRateLimit(`suriix-events:${ipAddress}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", error: "Too many integration requests." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, code: "DATABASE_NOT_CONFIGURED", error: "Database is not configured." },
      { status: 503 }
    );
  }

  const secret = getSuriixWebhookSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, code: "INTEGRATION_NOT_CONFIGURED", error: "Webhook secret is not configured." },
      { status: 503 }
    );
  }

  const timestamp = request.headers.get("x-suriix-timestamp") ?? "";
  const signature = request.headers.get("x-suriix-signature") ?? "";

  const tsCheck = verifySuriixTimestamp(timestamp);
  if (!tsCheck.ok) {
    return NextResponse.json(
      { ok: false, code: "INVALID_TIMESTAMP", error: tsCheck.reason },
      { status: 401 }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY", error: "Could not read request body." },
      { status: 400 }
    );
  }

  if (!verifySuriixSignature(timestamp, rawBody, signature, secret)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SIGNATURE", error: "HMAC-SHA256 signature verification failed." },
      { status: 401 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = suriixEventPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        error: "Invalid integration event payload.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const result = await processSuriixIntegrationEvent(parsed.data, prisma, {
    ipAddress: ipAddress === "unknown" ? null : ipAddress,
  });
  return NextResponse.json(result.body, { status: result.httpStatus });
}
