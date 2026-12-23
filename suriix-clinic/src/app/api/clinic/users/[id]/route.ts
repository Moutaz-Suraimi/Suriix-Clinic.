import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import {
  assertSameClinic,
  requireApiClinicUser,
  sanitizePermissionsForRole,
} from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  role: z.enum(["DOCTOR", "RECEPTIONIST", "STAFF"]).optional(),
  permissions: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
  isActive: z.boolean().optional(),
});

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
    select: { id: true, clinicId: true, role: true, isActive: true },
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
  const isSelf = target.id === auth.session.user.id;

  // Prevent clinic owner from locking themselves out or modifying their own role.
  if (isSelf && data.isActive === false) {
    return NextResponse.json(
      { error: "CANNOT_DEACTIVATE_SELF", message: "You cannot deactivate your own account." },
      { status: 400 }
    );
  }

  if (isSelf && data.role !== undefined) {
    return NextResponse.json(
      { error: "CANNOT_CHANGE_OWN_ROLE", message: "You cannot change your own role." },
      { status: 400 }
    );
  }

  // Never allow downgrading/promoting a CLINIC_OWNER account via staff endpoint.
  const nextRole: UserRole =
    target.role === "CLINIC_OWNER"
      ? target.role
      : data.role
        ? UserRole[data.role]
        : target.role;

  const permissions =
    data.permissions !== undefined
      ? sanitizePermissionsForRole(nextRole, data.permissions)
      : undefined;

  const nextEmail =
    data.email === undefined ? undefined : data.email === "" ? null : data.email;

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(nextEmail !== undefined ? { email: nextEmail } : {}),
      ...(target.role !== "CLINIC_OWNER" && data.role !== undefined ? { role: nextRole } : {}),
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
      lastLoginAt: true,
      updatedAt: true,
    },
  });

  // Immediately revoke all active sessions when an account is disabled.
  if (data.isActive === false) {
    await prisma.session.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action:
      data.isActive === false
        ? "CLINIC_USER_DEACTIVATED"
        : data.isActive === true && !target.isActive
          ? "CLINIC_USER_REACTIVATED"
          : "CLINIC_USER_UPDATED",
    entityType: "User",
    entityId: updated.id,
    metadata: {
      role: updated.role,
      isActive: updated.isActive,
      permissionsCount: updated.permissions.length,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ user: updated });
}
