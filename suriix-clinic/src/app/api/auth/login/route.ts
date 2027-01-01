import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";
import { getHomeRouteForUser } from "@/lib/auth/rbac";

const loginSchema = z.object({
  username: z.string().trim().min(2).max(120),
  password: z.string().min(1).max(200),
  portal: z.enum(["clinic", "admin"]).default("clinic"),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "DATABASE_NOT_CONFIGURED",
        message: "PostgreSQL DATABASE_URL is not configured on this server yet.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Username and password are required." },
      { status: 400 }
    );
  }

  const { username, password, portal } = parsed.data;
  const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = request.headers.get("user-agent") ?? null;

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: username, mode: "insensitive" } },
          { email: { equals: username, mode: "insensitive" } },
        ],
      },
      include: {
        clinic: {
          select: { id: true, status: true, nameAr: true, nameEn: true },
        },
      },
    });

  if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
    await recordAuditLog({
      clinicId: user?.clinicId ?? null,
      actorUserId: user?.id ?? null,
      action: "AUTH_LOGIN_FAILED",
      entityType: "User",
      entityId: user?.id ?? null,
      metadata: { username, portal },
      ipAddress,
    });
    return NextResponse.json(
      { error: "INVALID_CREDENTIALS", message: "Invalid username or password." },
      { status: 401 }
    );
  }

  // Strictly separate clinic login portal from hidden Suriix admin portal.
  // Always return generic 401 so account types cannot be enumerated.
  if (portal === "clinic" && user.role === "SUPER_ADMIN") {
    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_PORTAL_MISMATCH",
      entityType: "User",
      entityId: user.id,
      metadata: { portal },
      ipAddress,
    });
    return NextResponse.json(
      { error: "INVALID_CREDENTIALS", message: "Invalid username or password." },
      { status: 401 }
    );
  }

  if (portal === "admin" && user.role !== "SUPER_ADMIN") {
    await recordAuditLog({
      clinicId: user.clinicId,
      actorUserId: user.id,
      action: "AUTH_ADMIN_PORTAL_DENIED",
      entityType: "User",
      entityId: user.id,
      metadata: { portal, role: user.role },
      ipAddress,
    });
    return NextResponse.json(
      { error: "INVALID_CREDENTIALS", message: "Invalid username or password." },
      { status: 401 }
    );
  }

  if (user.role !== "SUPER_ADMIN") {
    if (!user.clinic || user.clinic.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "CLINIC_SUSPENDED", message: "This clinic account is currently suspended." },
        { status: 403 }
      );
    }
  }

  const { rawToken, expiresAt } = await createSession({
    userId: user.id,
    ipAddress,
    userAgent,
  });
  await setSessionCookie(rawToken, expiresAt);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await recordAuditLog({
    clinicId: user.clinicId,
    actorUserId: user.id,
    action: "AUTH_LOGIN_SUCCESS",
    entityType: "User",
    entityId: user.id,
    ipAddress,
  });

    return NextResponse.json({
      redirectTo: getHomeRouteForUser({ role: user.role, permissions: user.permissions }),
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        clinicId: user.clinicId,
        clinicNameAr: user.clinic?.nameAr ?? null,
        clinicNameEn: user.clinic?.nameEn ?? null,
        permissions: user.permissions,
      },
    });
  } catch (err) {
    const errObj = err as { code?: string; name?: string; message?: string };
    const code = errObj.code || errObj.name || "SERVER_ERROR";
    const safeMsg = String(errObj.message || "Login failed")
      .replace(/postgres(ql)?:\/\/\S+/gi, "[REDACTED_URL]")
      .slice(0, 200);
    console.error("[AUTH_LOGIN_ERROR]", code, safeMsg);
    return NextResponse.json(
      {
        error: "DATABASE_ERROR",
        code,
        message: `تعذّر الاتصال بقاعدة البيانات (${code}).`,
      },
      { status: 500 }
    );
  }
}
