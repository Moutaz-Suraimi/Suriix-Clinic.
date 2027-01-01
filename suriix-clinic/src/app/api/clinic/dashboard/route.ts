import { NextResponse } from "next/server";
import { connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/clinic/context";

function getTodayBucket(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Real tenant-scoped clinic dashboard overview using existing Prisma tables only.
 * Returns zero Demo/hardcoded metrics.
 */
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser();
  if (auth.error) return auth.error;

  const clinicId = auth.clinicId;
  const today = getTodayBucket();

  const last7Dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Dates.push(d.toISOString().slice(0, 10));
  }

  const [
    clinicCtx,
    patientsCount,
    doctorsCount,
    staffCount,
    todayQueueTotal,
    activeQueueCount,
    prescriptionsCount,
    todayQueueEntries,
    weeklyQueueRows,
  ] = await Promise.all([
    getActiveClinicContext(clinicId),
    prisma.patient.count({ where: { clinicId, isActive: true } }),
    prisma.user.count({
      where: { clinicId, isActive: true, role: { in: ["DOCTOR", "CLINIC_OWNER"] } },
    }),
    prisma.user.count({
      where: { clinicId, isActive: true, role: { in: ["RECEPTIONIST", "STAFF"] } },
    }),
    prisma.queueEntry.count({ where: { clinicId, queueDate: today } }),
    prisma.queueEntry.count({
      where: {
        clinicId,
        queueDate: today,
        status: { in: ["WAITING", "ALMOST_READY", "CALLED", "IN_CONSULTATION"] },
      },
    }),
    prisma.prescription.count({ where: { clinicId } }),
    prisma.queueEntry.findMany({
      where: { clinicId, queueDate: today },
      orderBy: [{ createdAt: "desc" }],
      take: 10,
      select: {
        id: true,
        ticketCode: true,
        status: true,
        createdAt: true,
        patient: {
          select: { fileCode: true, fullName: true },
        },
        doctor: {
          select: { fullName: true },
        },
      },
    }),
    prisma.queueEntry.findMany({
      where: {
        clinicId,
        queueDate: { in: last7Dates },
      },
      select: {
        queueDate: true,
        status: true,
      },
    }),
  ]);

  const weeklyMap = new Map<string, { scheduled: number; completed: number }>();
  for (const dateKey of last7Dates) {
    weeklyMap.set(dateKey, { scheduled: 0, completed: 0 });
  }
  for (const row of weeklyQueueRows) {
    const bucket = weeklyMap.get(row.queueDate);
    if (!bucket) continue;
    bucket.scheduled += 1;
    if (row.status === "COMPLETED") bucket.completed += 1;
  }

  const weeklyActivity = last7Dates.map((dateKey) => {
    const d = new Date(`${dateKey}T00:00:00.000Z`);
    const enDay = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
    const arDay = d.toLocaleDateString("ar-SA", { weekday: "short", timeZone: "UTC" });
    const bucket = weeklyMap.get(dateKey) ?? { scheduled: 0, completed: 0 };
    return {
      date: dateKey,
      day: { ar: arDay, en: enDay },
      scheduled: bucket.scheduled,
      completed: bucket.completed,
    };
  });

  const clinicProfile = await prisma.clinic.findUnique({
    where: { id: clinicId },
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
      workingDaysAr: true,
      workingDaysEn: true,
      workingHours: true,
      status: true,
    },
  });

  return NextResponse.json({
    clinic: clinicProfile,
    plan: clinicCtx?.plan ?? null,
    subscription: clinicCtx?.subscription ?? null,
    stats: {
      patients: patientsCount,
      doctors: doctorsCount,
      staff: staffCount,
      todayQueueTotal,
      activeQueue: activeQueueCount,
      prescriptions: prescriptionsCount,
    },
    weeklyActivity,
    todayQueue: todayQueueEntries.map((entry) => ({
      id: entry.id,
      ticketCode: entry.ticketCode,
      status: entry.status,
      time: entry.createdAt.toISOString().slice(11, 16),
      patientCode: entry.patient.fileCode,
      patientName: entry.patient.fullName,
      doctorName: entry.doctor.fullName,
    })),
  });
}
