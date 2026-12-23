import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";

/**
 * Platform system health check. Never exposes secrets, keys, or connection strings.
 */
export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      database: { status: "unconfigured", latencyMs: null },
      integration: { webhookSecretConfigured: false, events: [] },
    });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const t0 = Date.now();
  let dbStatus: "ok" | "error" = "ok";
  let latencyMs: number | null = null;
  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    latencyMs = Date.now() - t0;
  } catch {
    dbStatus = "error";
  }

  const [processedCount, failedCount, pendingCount, lastSuccess, lastFailure, recentEvents] =
    await Promise.all([
      prisma.integrationInboxEvent.count({ where: { processingStatus: "PROCESSED" } }),
      prisma.integrationInboxEvent.count({ where: { processingStatus: "FAILED" } }),
      prisma.integrationInboxEvent.count({
        where: { processingStatus: { in: ["PENDING", "PROCESSING"] } },
      }),
      prisma.integrationInboxEvent.findFirst({
        where: { processingStatus: "PROCESSED" },
        orderBy: { processedAt: "desc" },
        select: { eventType: true, processedAt: true },
      }),
      prisma.integrationInboxEvent.findFirst({
        where: { processingStatus: "FAILED" },
        orderBy: { receivedAt: "desc" },
        select: { eventType: true, receivedAt: true, errorMessage: true },
      }),
      prisma.integrationInboxEvent.findMany({
        orderBy: { receivedAt: "desc" },
        take: 20,
        select: {
          id: true,
          eventId: true,
          eventType: true,
          processingStatus: true,
          receivedAt: true,
          processedAt: true,
          errorMessage: true,
        },
      }),
    ]);

  return NextResponse.json({
    database: { status: dbStatus, latencyMs },
    api: { status: "ok", timestamp: new Date().toISOString() },
    integration: {
      webhookSecretConfigured: Boolean(
        process.env.SURIIX_CLINIC_WEBHOOK_SECRET?.trim() ||
          process.env.SURIIX_WEBHOOK_SECRET?.trim()
      ),
      processedCount,
      failedCount,
      pendingCount,
      lastSuccess,
      lastFailure,
      recentEvents,
    },
  });
}
