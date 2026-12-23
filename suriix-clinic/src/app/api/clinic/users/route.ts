import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import {
  requireApiClinicUser,
  sanitizePermissionsForRole,
} from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";
import {
  checkClinicUserPlanLimit,
  getActiveClinicContext,
} from "@/lib/clinic/context";

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().trim().email().optional().or(z.literal("")),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(8).max(200),
  role: z.enum(["DOCTOR", "RECEPTIONIST", "STAFF"]),
  permissions: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
});

/**
 * Lists users strictly belonging to the authenticated clinic owner's clinicId,
 * together with active plan seat usage & limits. Never returns passwordHash.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("users.manage");
  if (auth.error) return auth.error;

  const [users, clinicCtx] = await Promise.all([
    prisma.user.findMany({
      where: { clinicId: auth.clinicId },
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        permissions: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    }),
    getActiveClinicContext(auth.clinicId),
  ]);

  const activeUsers = users.filter((u) => u.isActive);
  const usage = {
    totalUsers: activeUsers.length,
    doctorsCount: activeUsers.filter(
      (u) => u.role === "DOCTOR" || u.role === "CLINIC_OWNER"
    ).length,
    staffCount: activeUsers.filter(
      (u) => u.role === "RECEPTIONIST" || u.role === "STAFF"
    ).length,
    limits: clinicCtx?.plan.limits ?? {
      maxDoctors: 2,
      maxStaff: 3,
      maxUsers: 5,
      maxBranches: 1,
    },
    planCode: clinicCtx?.plan.code ?? "basic",
    planNameAr: clinicCtx?.plan.nameAr ?? "Basic — الأساسية",
    planNameEn: clinicCtx?.plan.nameEn ?? "Basic",
  };

  return NextResponse.json({ users, usage });
}

/**
 * Creates a staff/doctor/receptionist account bound strictly to `auth.clinicId`.
 * Any `clinicId` or elevated role sent by the client is ignored/rejected.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("users.manage");
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const email = data.email ? data.email : null;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: data.username }, ...(email ? [{ email }] : [])],
    },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json(
      { error: "USER_EXISTS", message: "Username or email is already in use." },
      { status: 409 }
    );
  }

  // Enforce active subscription plan seat limits server-side.
  const limitCheck = await checkClinicUserPlanLimit(auth.clinicId, data.role);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { error: limitCheck.code, message: limitCheck.message },
      { status: 403 }
    );
  }

  const roleEnum = UserRole[data.role];
  const sanitizedPermissions = sanitizePermissionsForRole(
    roleEnum,
    data.permissions ?? []
  );

  const created = await prisma.user.create({
    data: {
      clinicId: auth.clinicId,
      username: data.username,
      email,
      fullName: data.fullName,
      passwordHash: hashPassword(data.password),
      role: roleEnum,
      permissions: sanitizedPermissions,
      isActive: true,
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
      createdAt: true,
    },
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "CLINIC_USER_CREATED",
    entityType: "User",
    entityId: created.id,
    metadata: {
      role: created.role,
      username: created.username,
      permissionsCount: created.permissions.length,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ user: created }, { status: 201 });
}
