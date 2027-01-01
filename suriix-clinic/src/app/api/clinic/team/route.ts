import { NextResponse } from "next/server";
import { connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";

/**
 * Minimal non-sensitive team directory for authenticated clinic users
 * (used by Doctors directory and Queue doctor selector). Never exposes hashes/emails.
 */
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser();
  if (auth.error) return auth.error;

  const members = await prisma.user.findMany({
    where: { clinicId: auth.clinicId },
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
    select: {
      id: true,
      fullName: true,
      role: true,
      permissions: true,
      isActive: true,
      lastLoginAt: true,
    },
  });

  return NextResponse.json({
    members: members.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      role: m.role,
      permissions: m.permissions,
      isActive: m.isActive,
      lastLoginAt: m.lastLoginAt ? m.lastLoginAt.toISOString() : null,
    })),
  });
}
