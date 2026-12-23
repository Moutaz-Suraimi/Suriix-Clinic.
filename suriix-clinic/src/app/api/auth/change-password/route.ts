import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireApiAuth } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const schema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.session.user.id },
    select: { id: true, clinicId: true, passwordHash: true },
  });

  if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json(
      { error: "INVALID_PASSWORD", message: "Current password is incorrect." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    }),
    // Revoke all other sessions except the current one.
    prisma.session.updateMany({
      where: {
        userId: user.id,
        id: { not: auth.session.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    }),
  ]);

  await recordAuditLog({
    clinicId: user.clinicId,
    actorUserId: user.id,
    action: "AUTH_PASSWORD_CHANGED",
    entityType: "User",
    entityId: user.id,
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ ok: true });
}
