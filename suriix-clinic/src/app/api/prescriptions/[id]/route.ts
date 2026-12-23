import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { assertSameClinic, requireApiClinicUser } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";

const itemSchema = z.object({
  medicationName: z.string().trim().min(1).max(160),
  dosage: z.string().trim().min(1).max(100),
  route: z.string().trim().min(1).max(100),
  duration: z.string().trim().min(1).max(100),
  instructions: z.string().trim().max(400).optional(),
});

const patchSchema = z.object({
  action: z.enum(["update", "approve", "cancel"]).default("update"),
  diagnosis: z.string().trim().max(500).optional(),
  generalNotes: z.string().trim().max(1000).optional(),
  amendmentReason: z.string().trim().min(3).max(400).optional(),
  items: z.array(itemSchema).min(1).max(30).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("patients.read");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const rx = await prisma.prescription.findUnique({
    where: { id },
    include: {
      patient: { select: { id: true, fileCode: true, fullName: true } },
      doctor: { select: { id: true, fullName: true } },
      approvedBy: { select: { id: true, fullName: true } },
      items: { orderBy: { sortOrder: "asc" } },
      revisions: {
        orderBy: { createdAt: "desc" },
        include: { editedBy: { select: { id: true, fullName: true } } },
      },
    },
  });

  if (!rx || !assertSameClinic(auth.session.user, rx.clinicId)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ prescription: rx });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser("prescriptions.create");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.prescription.findUnique({
    where: { id },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });

  if (!existing || !assertSameClinic(auth.session.user, existing.clinicId)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (data.action === "approve") {
    const approvedCheck = await requireApiClinicUser("prescriptions.approve");
    if (approvedCheck.error) return approvedCheck.error;

    if (existing.status === "CANCELLED") {
      return NextResponse.json(
        { error: "CANNOT_APPROVE_CANCELLED" },
        { status: 400 }
      );
    }

    const updated = await prisma.prescription.update({
      where: { id: existing.id },
      data: {
        status: "APPROVED",
        approvedAt: existing.approvedAt ?? new Date(),
        approvedById: auth.session.user.id,
      },
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });

    await recordAuditLog({
      clinicId: auth.clinicId,
      actorUserId: auth.session.user.id,
      action: "PRESCRIPTION_APPROVED",
      entityType: "Prescription",
      entityId: updated.id,
      metadata: { referenceNumber: updated.referenceNumber },
      ipAddress,
    });

    return NextResponse.json({ prescription: updated });
  }

  if (data.action === "cancel") {
    if (!data.amendmentReason && existing.status === "APPROVED") {
      return NextResponse.json(
        {
          error: "REASON_REQUIRED",
          message: "Cancelling an approved prescription requires an explicit reason.",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (existing.status === "APPROVED") {
        await tx.prescriptionRevision.create({
          data: {
            prescriptionId: existing.id,
            editedById: auth.session.user.id,
            revisionNumber: existing.revisionCount,
            reason: data.amendmentReason ?? "Cancelled",
            snapshot: {
              status: existing.status,
              diagnosis: existing.diagnosis,
              generalNotes: existing.generalNotes,
              items: existing.items,
            },
          },
        });
      }
      return tx.prescription.update({
        where: { id: existing.id },
        data: { status: "CANCELLED", revisionCount: existing.revisionCount + 1 },
      });
    });

    await recordAuditLog({
      clinicId: auth.clinicId,
      actorUserId: auth.session.user.id,
      action: "PRESCRIPTION_CANCELLED",
      entityType: "Prescription",
      entityId: updated.id,
      metadata: {
        referenceNumber: updated.referenceNumber,
        reason: data.amendmentReason ?? null,
      },
      ipAddress,
    });

    return NextResponse.json({ prescription: updated });
  }

  // Standard update — strictly require amendmentReason if already APPROVED.
  if (existing.status === "APPROVED" && !data.amendmentReason) {
    return NextResponse.json(
      {
        error: "AMENDMENT_REASON_REQUIRED",
        message: "Approved prescriptions cannot be edited without recording an amendment reason.",
      },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (existing.status === "APPROVED") {
      await tx.prescriptionRevision.create({
        data: {
          prescriptionId: existing.id,
          editedById: auth.session.user.id,
          revisionNumber: existing.revisionCount,
          reason: data.amendmentReason!,
          snapshot: {
            status: existing.status,
            diagnosis: existing.diagnosis,
            generalNotes: existing.generalNotes,
            items: existing.items,
          },
        },
      });
    }

    if (data.items) {
      await tx.prescriptionItem.deleteMany({
        where: { prescriptionId: existing.id },
      });
    }

    return tx.prescription.update({
      where: { id: existing.id },
      data: {
        ...(data.diagnosis !== undefined ? { diagnosis: data.diagnosis } : {}),
        ...(data.generalNotes !== undefined ? { generalNotes: data.generalNotes } : {}),
        ...(existing.status === "APPROVED"
          ? { revisionCount: existing.revisionCount + 1 }
          : {}),
        ...(data.items
          ? {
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
            }
          : {}),
      },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        revisions: { orderBy: { createdAt: "desc" } },
      },
    });
  });

  await recordAuditLog({
    clinicId: auth.clinicId,
    actorUserId: auth.session.user.id,
    action:
      existing.status === "APPROVED"
        ? "PRESCRIPTION_AMENDED_AFTER_APPROVAL"
        : "PRESCRIPTION_UPDATED",
    entityType: "Prescription",
    entityId: updated.id,
    metadata: {
      referenceNumber: updated.referenceNumber,
      reason: data.amendmentReason ?? null,
      revisionCount: updated.revisionCount,
    },
    ipAddress,
  });

  return NextResponse.json({ prescription: updated });
}
