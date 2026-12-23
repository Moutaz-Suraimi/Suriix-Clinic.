import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { assertSameClinic, hasPermission, requireApiAuth } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const patchSchema = z.object({
  action: z.enum([
    "almost_ready",
    "call",
    "in_consultation",
    "delay",
    "complete",
    "cancel",
    "revoke_link",
  ]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { user } = auth.session;
  if (!user.clinicId || user.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  if (!hasPermission(user, "queue.manage") && !hasPermission(user, "queue.call")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const { id } = await context.params;
  const entry = await prisma.queueEntry.findUnique({
    where: { id },
  });

  if (!entry || !assertSameClinic(user, entry.clinicId)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const action = parsed.data.action;
  const now = new Date();
  let updateData: Record<string, unknown> = {};

  switch (action) {
    case "almost_ready":
      updateData = { status: "ALMOST_READY" };
      break;
    case "call":
      updateData = { status: "CALLED", calledAt: now };
      break;
    case "in_consultation":
      updateData = { status: "IN_CONSULTATION", calledAt: entry.calledAt ?? now };
      break;
    case "delay": {
      const last = await prisma.queueEntry.findFirst({
        where: {
          clinicId: entry.clinicId,
          doctorId: entry.doctorId,
          queueDate: entry.queueDate,
        },
        orderBy: { priorityOrder: "desc" },
        select: { priorityOrder: true },
      });
      updateData = {
        status: "WAITING",
        priorityOrder: (last?.priorityOrder ?? entry.priorityOrder) + 10,
      };
      break;
    }
    case "complete":
      updateData = {
        status: "COMPLETED",
        completedAt: now,
        trackingRevokedAt: entry.trackingRevokedAt ?? now,
      };
      break;
    case "cancel":
      updateData = {
        status: "CANCELLED",
        trackingRevokedAt: entry.trackingRevokedAt ?? now,
      };
      break;
    case "revoke_link":
      updateData = { trackingRevokedAt: now };
      break;
  }

  const updated = await prisma.queueEntry.update({
    where: { id: entry.id },
    data: updateData,
    select: {
      id: true,
      ticketCode: true,
      status: true,
      priorityOrder: true,
      calledAt: true,
      completedAt: true,
      trackingRevokedAt: true,
      updatedAt: true,
    },
  });

  await recordAuditLog({
    clinicId: entry.clinicId,
    actorUserId: user.id,
    action: `QUEUE_${action.toUpperCase()}`,
    entityType: "QueueEntry",
    entityId: entry.id,
    metadata: { ticketCode: entry.ticketCode },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ entry: updated });
}
