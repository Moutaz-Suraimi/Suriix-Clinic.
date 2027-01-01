import { NextResponse } from "next/server";
import { connection } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const updateSettingsSchema = z.object({
  nameAr: z.string().trim().min(2).max(150).optional(),
  nameEn: z.string().trim().max(150).optional().nullable(),
  specialtyAr: z.string().trim().min(2).max(150).optional(),
  specialtyEn: z.string().trim().max(150).optional().nullable(),
  addressAr: z.string().trim().max(250).optional().nullable(),
  addressEn: z.string().trim().max(250).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().optional().or(z.literal("")).nullable(),
  workingDaysAr: z.string().trim().max(120).optional().nullable(),
  workingDaysEn: z.string().trim().max(120).optional().nullable(),
  workingHours: z.string().trim().max(120).optional().nullable(),
});

/**
 * Returns real clinic profile strictly scoped to `auth.clinicId`.
 */
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser();
  if (auth.error) return auth.error;

  const clinic = await prisma.clinic.findUnique({
    where: { id: auth.clinicId },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      specialtyAr: true,
      specialtyEn: true,
      addressAr: true,
      addressEn: true,
      phone: true,
      email: true,
      logoUrl: true,
      workingDaysAr: true,
      workingDaysEn: true,
      workingHours: true,
      status: true,
      updatedAt: true,
    },
  });

  if (!clinic) {
    return NextResponse.json({ error: "CLINIC_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ clinic });
}

/**
 * Updates real clinic profile strictly scoped to `auth.clinicId`.
 */
export async function PATCH(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("settings.manage");
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = await prisma.clinic.update({
    where: { id: auth.clinicId },
    data: {
      ...(data.nameAr !== undefined ? { nameAr: data.nameAr } : {}),
      ...(data.nameEn !== undefined ? { nameEn: data.nameEn || null } : {}),
      ...(data.specialtyAr !== undefined ? { specialtyAr: data.specialtyAr } : {}),
      ...(data.specialtyEn !== undefined ? { specialtyEn: data.specialtyEn || null } : {}),
      ...(data.addressAr !== undefined ? { addressAr: data.addressAr || null } : {}),
      ...(data.addressEn !== undefined ? { addressEn: data.addressEn || null } : {}),
      ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
      ...(data.email !== undefined ? { email: data.email || null } : {}),
      ...(data.workingDaysAr !== undefined ? { workingDaysAr: data.workingDaysAr || null } : {}),
      ...(data.workingDaysEn !== undefined ? { workingDaysEn: data.workingDaysEn || null } : {}),
      ...(data.workingHours !== undefined ? { workingHours: data.workingHours || null } : {}),
    },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      specialtyAr: true,
      specialtyEn: true,
      addressAr: true,
      addressEn: true,
      phone: true,
      email: true,
      logoUrl: true,
      workingDaysAr: true,
      workingDaysEn: true,
      workingHours: true,
      status: true,
      updatedAt: true,
    },
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "CLINIC_SETTINGS_UPDATED",
    entityType: "Clinic",
    entityId: updated.id,
    metadata: { updatedFields: Object.keys(data) },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ clinic: updated });
}
