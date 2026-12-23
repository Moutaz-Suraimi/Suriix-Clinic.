import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const patchSchema = z.object({
  status: z.enum(["NEW", "IN_REVIEW", "APPROVED", "REJECTED", "CONVERTED"]),
  adminNotes: z.string().trim().max(1200).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.subscriptionRequest.findUnique({ where: { id } });
  if (!existing) {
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

  const updated = await prisma.subscriptionRequest.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.adminNotes !== undefined ? { adminNotes: parsed.data.adminNotes } : {}),
    },
  });

  await recordAuditLog({
    actorUserId: auth.session.user.id,
    action: "ADMIN_SUBSCRIPTION_REQUEST_UPDATED",
    entityType: "SubscriptionRequest",
    entityId: updated.id,
    metadata: { previousStatus: existing.status, nextStatus: updated.status },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ request: updated });
}
