import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { hashToken } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

const schema = z.object({
  token: z.string().trim().min(16).max(256),
  newPassword: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Valid token and password (8+ chars) are required." },
      { status: 400 }
    );
  }

  const tokenHash = hashToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, clinicId: true, isActive: true } } },
  });

  if (
    !record ||
    record.usedAt ||
    record.expiresAt.getTime() <= Date.now() ||
    !record.user.isActive
  ) {
    return NextResponse.json(
      { error: "INVALID_OR_EXPIRED_TOKEN", message: "Reset token is invalid or expired." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.user.id },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    }),
    // Revoke every active session on password reset.
    prisma.session.updateMany({
      where: { userId: record.user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await recordAuditLog({
    clinicId: record.user.clinicId,
    actorUserId: record.user.id,
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: record.user.id,
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ ok: true });
}
