import { NextResponse } from "next/server";
import { connection } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const createPatientSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().or(z.literal("")),
  dateOfBirth: z.string().trim().optional().or(z.literal("")),
  allergies: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

/**
 * Lists real patients strictly scoped to `auth.clinicId`.
 */
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("patients.read");
  if (auth.error) return auth.error;

  const patients = await prisma.patient.findMany({
    where: { clinicId: auth.clinicId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fileCode: true,
      fullName: true,
      phone: true,
      gender: true,
      dateOfBirth: true,
      allergies: true,
      notes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      visits: {
        orderBy: { visitedAt: "desc" },
        take: 1,
        select: { visitedAt: true },
      },
    },
  });

  return NextResponse.json({
    patients: patients.map((p) => ({
      id: p.id,
      fileCode: p.fileCode,
      fullName: p.fullName,
      phone: p.phone,
      gender: p.gender,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
      allergies: p.allergies,
      notes: p.notes,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString().slice(0, 10),
      lastVisit: p.visits[0]?.visitedAt.toISOString().slice(0, 10) ?? null,
    })),
  });
}

/**
 * Creates a real patient strictly bound to `auth.clinicId` with auto-generated fileCode.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("patients.write");
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createPatientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const count = await prisma.patient.count({ where: { clinicId: auth.clinicId } });
  const fileCode = `PT-${String(count + 1).padStart(4, "0")}`;

  let dob: Date | null = null;
  if (data.dateOfBirth) {
    const parsedDate = new Date(data.dateOfBirth);
    if (!Number.isNaN(parsedDate.getTime())) dob = parsedDate;
  }

  const created = await prisma.patient.create({
    data: {
      clinicId: auth.clinicId,
      fileCode,
      fullName: data.fullName,
      phone: data.phone || null,
      gender: data.gender || null,
      dateOfBirth: dob,
      allergies: data.allergies || null,
      notes: data.notes || null,
      isActive: true,
    },
    select: {
      id: true,
      fileCode: true,
      fullName: true,
      phone: true,
      gender: true,
      dateOfBirth: true,
      allergies: true,
      notes: true,
      isActive: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: "PATIENT_CREATED",
    entityType: "Patient",
    entityId: created.id,
    metadata: { fileCode: created.fileCode },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json(
    {
      patient: {
        ...created,
        dateOfBirth: created.dateOfBirth ? created.dateOfBirth.toISOString().slice(0, 10) : null,
        createdAt: created.createdAt.toISOString().slice(0, 10),
        lastVisit: null,
      },
    },
    { status: 201 }
  );
}
