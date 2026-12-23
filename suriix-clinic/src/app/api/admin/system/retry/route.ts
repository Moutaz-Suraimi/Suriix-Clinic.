import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";
import {
  processSuriixIntegrationEvent,
  suriixEventPayloadSchema,
} from "@/lib/integrations/suriix";

const retrySchema = z.object({
  eventId: z.string().trim().min(1).max(160),
});

/**
 * Super Admin action: safely retries a FAILED or PENDING IntegrationInboxEvent.
 * Idempotency is strictly enforced by processSuriixIntegrationEvent.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = retrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const record = await prisma.integrationInboxEvent.findUnique({
    where: { eventId: parsed.data.eventId },
  });

  if (!record) {
    return NextResponse.json({ error: "EVENT_NOT_FOUND" }, { status: 404 });
  }

  if (record.processingStatus === "PROCESSED") {
    return NextResponse.json({
      ok: true,
      code: "ALREADY_PROCESSED",
      eventId: record.eventId,
    });
  }

  const payloadParsed = suriixEventPayloadSchema.safeParse(record.payload);
  if (!payloadParsed.success) {
    return NextResponse.json(
      { ok: false, error: "INVALID_STORED_PAYLOAD" },
      { status: 400 }
    );
  }

  const result = await processSuriixIntegrationEvent(payloadParsed.data, prisma, {
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  await recordAuditLog({
    actorUserId: auth.session.user.id,
    action: "ADMIN_INTEGRATION_EVENT_RETRIED",
    entityType: "IntegrationInboxEvent",
    entityId: record.id,
    metadata: { eventId: record.eventId, resultCode: result.body.code },
  });

  return NextResponse.json(result.body, { status: result.httpStatus });
}
