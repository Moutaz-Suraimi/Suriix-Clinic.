import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { assertSameClinic, requireApiClinicUser } from "@/lib/auth/rbac";

/**
 * Clinic Owner action: returns recent AuditLog entries for a specific employee
 * strictly scoped to the authenticated owner's clinicId.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("users.manage");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, clinicId: true, username: true, fullName: true },
  });

  if (!target || !target.clinicId || !assertSameClinic(auth.session.user, target.clinicId)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const logs = await prisma.auditLog.findMany({
    where: {
      clinicId: auth.clinicId,
      OR: [{ actorUserId: target.id }, { entityId: target.id }],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      action: true,
      entityType: true,
      metadata: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user: target, logs });
}
