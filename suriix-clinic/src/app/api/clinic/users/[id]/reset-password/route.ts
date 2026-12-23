import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { assertSameClinic, requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const resetSchema = z.object({
  newPassword: z.string().min(8).max(200),
});

/**
 * Clinic Owner action: securely resets a staff member's password in the same clinic
 * and revokes all of that user's active sessions.
 */
export async function POST(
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
    select: { id: true, clinicId: true, username: true, role: true },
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

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    }),
    prisma.session.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "CLINIC_USER_PASSWORD_RESET",
    entityType: "User",
    entityId: target.id,
    metadata: { targetUsername: target.username },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ ok: true });
}
