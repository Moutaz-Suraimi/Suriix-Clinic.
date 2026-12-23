import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { generateOpaqueToken, hashToken } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

const schema = z.object({
  identifier: z.string().trim().min(2).max(160),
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
    return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const identifier = parsed.data.identifier;
  const user = await prisma.user.findFirst({
    where: {
      isActive: true,
      OR: [{ username: identifier }, { email: identifier }],
    },
    select: { id: true, clinicId: true },
  });

  if (user) {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    await recordAuditLog({
      clinicId: user.clinicId,
      actorUserId: user.id,
      action: "AUTH_PASSWORD_RESET_REQUESTED",
      entityType: "User",
      entityId: user.id,
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    });

    // Email provider is not configured in Phase 2.
    // Raw reset tokens are intentionally NEVER returned in the HTTP response.
  }

  // Generic response prevents username/email enumeration.
  return NextResponse.json({
    ok: true,
    emailDeliveryConfigured: false,
    message:
      "If a matching active account exists, a reset request has been logged. Connect an email provider to deliver reset links automatically.",
  });
}
