import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";
import { hashPassword } from "@/lib/auth/password";
import { generateOpaqueToken, hashToken } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

function buildTemporaryPassword(): string {
  // Human-readable strong temporary password (always >= 14 chars).
  return `Srx-${randomBytes(6).toString("base64url")}`;
}

function getBaseUrl(request: Request): string {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

/**
 * Super Admin endpoint to issue fresh one-time credentials for a clinic owner/user.
 * - Stores ONLY the scrypt password hash and SHA-256 activation token hash in DB.
 * - Revokes previous sessions and unused reset tokens.
 * - Returns the temporary password & activation link ONCE in the HTTPS response.
 * - Never allows issuing credentials for SUPER_ADMIN accounts.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      clinicId: true,
      username: true,
      email: true,
      fullName: true,
      role: true,
    },
  });

  if (!target || target.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const temporaryPassword = buildTemporaryPassword();
  const rawToken = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { passwordHash: hashPassword(temporaryPassword) },
    }),
    prisma.session.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.passwordResetToken.updateMany({
      where: { userId: target.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: target.id,
        tokenHash: hashToken(rawToken),
        expiresAt,
      },
    }),
  ]);

  await recordAuditLog({
    clinicId: target.clinicId,
    actorUserId: auth.session.user.id,
    action: "ADMIN_OWNER_CREDENTIALS_ISSUED",
    entityType: "User",
    entityId: target.id,
    metadata: { username: target.username, role: target.role },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  const baseUrl = getBaseUrl(request);
  return NextResponse.json({
    ok: true,
    user: {
      id: target.id,
      fullName: target.fullName,
      username: target.username,
      email: target.email,
    },
    temporaryPassword,
    activationUrl: `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`,
    loginUrl: `${baseUrl}/login`,
    expiresAt: expiresAt.toISOString(),
  });
}
