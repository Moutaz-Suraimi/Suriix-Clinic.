import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const patchSchema = z.object({
  action: z.enum(["activate", "suspend"]),
  reason: z.string().trim().max(500).optional(),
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
  const clinic = await prisma.clinic.findUnique({
    where: { id },
    select: { id: true, slug: true, status: true },
  });
  if (!clinic) {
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

  if (parsed.data.action === "suspend" && (!parsed.data.reason || parsed.data.reason.length < 3)) {
    return NextResponse.json(
      { error: "REASON_REQUIRED", message: "A reason is required to suspend a clinic." },
      { status: 400 }
    );
  }

  const nextStatus = parsed.data.action === "activate" ? "ACTIVE" : "SUSPENDED";
  const updated = await prisma.clinic.update({
    where: { id: clinic.id },
    data: { status: nextStatus },
    select: { id: true, slug: true, status: true, updatedAt: true },
  });

  if (nextStatus === "SUSPENDED") {
    await prisma.session.updateMany({
      where: {
        revokedAt: null,
        user: { clinicId: clinic.id },
      },
      data: { revokedAt: new Date() },
    });
  }

  await recordAuditLog({
    clinicId: clinic.id,
    actorUserId: auth.session.user.id,
    action: nextStatus === "SUSPENDED" ? "ADMIN_CLINIC_SUSPENDED" : "ADMIN_CLINIC_ACTIVATED",
    entityType: "Clinic",
    entityId: clinic.id,
    metadata: {
      previousStatus: clinic.status,
      nextStatus,
      reason: parsed.data.reason ?? null,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ clinic: updated });
}
