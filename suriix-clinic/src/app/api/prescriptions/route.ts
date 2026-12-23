import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";
import { generatePrescriptionReference } from "@/lib/prescriptions/reference";

const prescriptionItemSchema = z.object({
  medicationName: z.string().trim().min(1).max(160),
  dosage: z.string().trim().min(1).max(100),
  route: z.string().trim().min(1).max(100),
  duration: z.string().trim().min(1).max(100),
  instructions: z.string().trim().max(400).optional(),
});

const createPrescriptionSchema = z.object({
  patientId: z.string().trim().min(1),
  visitId: z.string().trim().min(1).optional(),
  diagnosis: z.string().trim().max(500).optional(),
  generalNotes: z.string().trim().max(1000).optional(),
  approveImmediately: z.boolean().optional(),
  items: z.array(prescriptionItemSchema).min(1).max(30),
});

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("patients.read");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId")?.trim() || undefined;

  const prescriptions = await prisma.prescription.findMany({
    where: {
      clinicId: auth.clinicId,
      ...(patientId ? { patientId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      patient: { select: { id: true, fileCode: true, fullName: true } },
      doctor: { select: { id: true, fullName: true, role: true } },
      approvedBy: { select: { id: true, fullName: true } },
      items: { orderBy: { sortOrder: "asc" } },
      revisions: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          revisionNumber: true,
          reason: true,
          createdAt: true,
          editedBy: { select: { id: true, fullName: true } },
        },
      },
    },
  });

  return NextResponse.json({ prescriptions });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  // Strictly enforces DOCTOR or CLINIC_OWNER server-side.
  const auth = await requireApiClinicUser("prescriptions.create");
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createPrescriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Verify patient belongs to the exact same clinic (tenant isolation).
  const patient = await prisma.patient.findFirst({
    where: { id: data.patientId, clinicId: auth.clinicId },
    select: { id: true },
  });
  if (!patient) {
    return NextResponse.json({ error: "PATIENT_NOT_FOUND" }, { status: 404 });
  }

  if (data.visitId) {
    const visit = await prisma.medicalVisit.findFirst({
      where: {
        id: data.visitId,
        clinicId: auth.clinicId,
        patientId: patient.id,
      },
      select: { id: true },
    });
    if (!visit) {
      return NextResponse.json({ error: "VISIT_NOT_FOUND" }, { status: 404 });
    }
  }

  const referenceNumber = generatePrescriptionReference();
  const isApproved = Boolean(data.approveImmediately);

  const created = await prisma.prescription.create({
    data: {
      clinicId: auth.clinicId,
      referenceNumber,
      patientId: patient.id,
      doctorId: auth.session.user.id,
      visitId: data.visitId ?? null,
      diagnosis: data.diagnosis ?? null,
      generalNotes: data.generalNotes ?? null,
      status: isApproved ? "APPROVED" : "DRAFT",
      approvedAt: isApproved ? new Date() : null,
      approvedById: isApproved ? auth.session.user.id : null,
      items: {
        create: data.items.map((item, idx) => ({
          medicationName: item.medicationName,
          dosage: item.dosage,
          route: item.route,
          duration: item.duration,
          instructions: item.instructions ?? null,
          sortOrder: idx,
        })),
      },
    },
    include: {
      patient: { select: { id: true, fileCode: true, fullName: true } },
      doctor: { select: { id: true, fullName: true } },
      items: { orderBy: { sortOrder: "asc" } },
    },
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action: isApproved ? "PRESCRIPTION_CREATED_AND_APPROVED" : "PRESCRIPTION_CREATED",
    entityType: "Prescription",
    entityId: created.id,
    metadata: {
      referenceNumber: created.referenceNumber,
      patientId: created.patientId,
      itemCount: created.items.length,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ prescription: created }, { status: 201 });
}
