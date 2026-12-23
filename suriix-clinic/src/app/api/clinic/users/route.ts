import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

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
  permissions: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
});

/**
 * Lists users strictly belonging to the authenticated user's clinicId.
 * Never returns passwordHash. Never allows cross-clinic access.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("users.manage");
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    where: { clinicId: auth.clinicId },
    orderBy: { createdAt: "desc" },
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

  return NextResponse.json({ users });
}

/**
 * Creates a staff/doctor/receptionist account bound strictly to `auth.clinicId`.
 * Any `clinicId` or `SUPER_ADMIN` role sent by the client is rejected/ignored.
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

  // Strip doctor-only clinical permissions for non-doctor roles.
  const doctorOnly = new Set([
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
  ]);
  const sanitizedPermissions =
    data.role === "DOCTOR"
      ? (data.permissions ?? [])
      : (data.permissions ?? []).filter((perm) => !doctorOnly.has(perm));

  const created = await prisma.user.create({
    data: {
      clinicId: auth.clinicId,
      username: data.username,
      email,
      fullName: data.fullName,
      passwordHash: hashPassword(data.password),
      role: UserRole[data.role],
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
      createdAt: true,
    },
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "CLINIC_USER_CREATED",
    entityType: "User",
    entityId: created.id,
    metadata: { role: created.role, username: created.username },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ user: created }, { status: 201 });
}
