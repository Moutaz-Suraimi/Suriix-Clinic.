import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { assertSameClinic, requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  permissions: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  isActive: z.boolean().optional(),
});

const DOCTOR_ONLY_PERMS = new Set([
  "medical_records.write",
  "prescriptions.create",
  "prescriptions.approve",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("users.manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, clinicId: true, role: true },
  });

  if (!target || !target.clinicId || !assertSameClinic(auth.session.user, target.clinicId)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const canHaveClinicalPerms = target.role === "DOCTOR" || target.role === "CLINIC_OWNER";
  const permissions = data.permissions
    ? canHaveClinicalPerms
      ? data.permissions
      : data.permissions.filter((p) => !DOCTOR_ONLY_PERMS.has(p))
    : undefined;

  // Prevent clinic owner from locking themselves out.
  if (target.id === auth.session.user.id && data.isActive === false) {
    return NextResponse.json(
      { error: "CANNOT_DEACTIVATE_SELF", message: "You cannot deactivate your own account." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(permissions !== undefined ? { permissions } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      role: true,
      permissions: true,
      isActive: true,
      updatedAt: true,
    },
  });

  if (data.isActive === false) {
    await prisma.session.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "CLINIC_USER_UPDATED",
    entityType: "User",
    entityId: updated.id,
    metadata: { isActive: updated.isActive, permissionsCount: updated.permissions.length },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ user: updated });
}
