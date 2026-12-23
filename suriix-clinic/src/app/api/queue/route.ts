import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hasPermission, requireApiAuth } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/auth/audit";
import {
  formatTicketCode,
  generateQueueToken,
  getQueueDateKey,
  hashQueueToken,
} from "@/lib/queue/ticket";

const createQueueSchema = z.object({
  patientId: z.string().trim().min(1),
  doctorId: z.string().trim().min(1),
});

function getBaseUrl(request: Request): string {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const url = new URL(request.url);
  return url.origin;
}

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { user } = auth.session;
  if (!user.clinicId || user.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  if (!hasPermission(user, "queue.manage") && !hasPermission(user, "queue.call")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get("doctorId")?.trim() || undefined;
  const queueDate = searchParams.get("date")?.trim() || getQueueDateKey();

  const entries = await prisma.queueEntry.findMany({
    where: {
      clinicId: user.clinicId,
      queueDate,
      ...(doctorId ? { doctorId } : {}),
    },
    orderBy: [{ priorityOrder: "asc" }, { ticketNumber: "asc" }],
    include: {
      patient: { select: { id: true, fileCode: true, fullName: true } },
      doctor: { select: { id: true, fullName: true } },
    },
  });

  // Compute ahead count strictly within each doctor's active queue.
  const activeAheadByDoctor = new Map<string, number>();
  const enriched = entries.map((entry) => {
    const isActiveWaiting =
      entry.status === "WAITING" || entry.status === "ALMOST_READY";
    const aheadCount = activeAheadByDoctor.get(entry.doctorId) ?? 0;
    if (isActiveWaiting) {
      activeAheadByDoctor.set(entry.doctorId, aheadCount + 1);
    }
    return {
      id: entry.id,
      ticketNumber: entry.ticketNumber,
      ticketCode: entry.ticketCode,
      queueDate: entry.queueDate,
      status: entry.status,
      aheadCount: isActiveWaiting ? aheadCount : 0,
      calledAt: entry.calledAt,
      completedAt: entry.completedAt,
      trackingExpiresAt: entry.trackingExpiresAt,
      trackingRevokedAt: entry.trackingRevokedAt,
      createdAt: entry.createdAt,
      patient: entry.patient,
      doctor: entry.doctor,
    };
  });

  return NextResponse.json({ queueDate, entries: enriched });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { user } = auth.session;
  if (!user.clinicId || user.role === "SUPER_ADMIN" || !hasPermission(user, "queue.manage")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createQueueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const clinicId = user.clinicId;
  const { patientId, doctorId } = parsed.data;

  const [patient, doctor] = await Promise.all([
    prisma.patient.findFirst({ where: { id: patientId, clinicId }, select: { id: true } }),
    prisma.user.findFirst({
      where: {
        id: doctorId,
        clinicId,
        isActive: true,
        role: { in: ["DOCTOR", "CLINIC_OWNER"] },
      },
      select: { id: true },
    }),
  ]);

  if (!patient) {
    return NextResponse.json({ error: "PATIENT_NOT_FOUND" }, { status: 404 });
  }
  if (!doctor) {
    return NextResponse.json({ error: "DOCTOR_NOT_FOUND" }, { status: 404 });
  }

  const queueDate = getQueueDateKey();
  const rawToken = generateQueueToken();
  const trackingTokenHash = hashQueueToken(rawToken);
  const trackingExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const entry = await prisma.$transaction(async (tx) => {
    const last = await tx.queueEntry.findFirst({
      where: { clinicId, doctorId, queueDate },
      orderBy: { ticketNumber: "desc" },
      select: { ticketNumber: true, priorityOrder: true },
    });

    const nextNumber = (last?.ticketNumber ?? 0) + 1;
    const nextPriority = (last?.priorityOrder ?? 0) + 10;

    return tx.queueEntry.create({
      data: {
        clinicId,
        patientId,
        doctorId,
        ticketNumber: nextNumber,
        ticketCode: formatTicketCode(nextNumber),
        queueDate,
        priorityOrder: nextPriority,
        status: "WAITING",
        trackingTokenHash,
        trackingExpiresAt,
      },
      include: {
        patient: { select: { id: true, fileCode: true, fullName: true } },
        doctor: { select: { id: true, fullName: true } },
      },
    });
  });

  await recordAuditLog({
    clinicId,
    actorUserId: user.id,
    action: "QUEUE_ENTRY_CREATED",
    entityType: "QueueEntry",
    entityId: entry.id,
    metadata: {
      ticketCode: entry.ticketCode,
      doctorId,
      queueDate,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  const trackingUrl = `${getBaseUrl(request)}/queue/${rawToken}`;

  return NextResponse.json(
    {
      entry: {
        id: entry.id,
        ticketNumber: entry.ticketNumber,
        ticketCode: entry.ticketCode,
        queueDate: entry.queueDate,
        status: entry.status,
        trackingExpiresAt: entry.trackingExpiresAt,
        patient: entry.patient,
        doctor: entry.doctor,
      },
      // Raw tracking URL is returned ONCE at creation time so receptionist can print/QR/share.
      trackingUrl,
    },
    { status: 201 }
  );
}
