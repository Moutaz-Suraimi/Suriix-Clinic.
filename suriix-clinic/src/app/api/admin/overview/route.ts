import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalClinics,
    activeClinics,
    suspendedClinics,
    trialClinics,
    pendingClinics,
    newClinicsLast30d,
    totalUsers,
    ownersCount,
    doctorsCount,
    receptionistsCount,
    staffCount,
    activeSubs,
    trialSubs,
    expiredSubs,
    suspendedSubs,
    newRequests,
    inReviewRequests,
    plans,
    subsByPlan,
    lastSuccessEvent,
    lastFailedEvent,
    pendingEventsCount,
  ] = await Promise.all([
    prisma.clinic.count(),
    prisma.clinic.count({ where: { status: "ACTIVE" } }),
    prisma.clinic.count({ where: { status: "SUSPENDED" } }),
    prisma.clinic.count({ where: { status: "TRIAL" } }),
    prisma.clinic.count({ where: { status: "PENDING" } }),
    prisma.clinic.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.user.count({ where: { role: { not: "SUPER_ADMIN" } } }),
    prisma.user.count({ where: { role: "CLINIC_OWNER" } }),
    prisma.user.count({ where: { role: "DOCTOR" } }),
    prisma.user.count({ where: { role: "RECEPTIONIST" } }),
    prisma.user.count({ where: { role: "STAFF" } }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.subscription.count({ where: { status: "TRIAL" } }),
    prisma.subscription.count({ where: { status: "EXPIRED" } }),
    prisma.subscription.count({ where: { status: "SUSPENDED" } }),
    prisma.subscriptionRequest.count({ where: { status: "NEW" } }),
    prisma.subscriptionRequest.count({ where: { status: "IN_REVIEW" } }),
    prisma.plan.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, code: true, nameAr: true, nameEn: true },
    }),
    prisma.subscription.groupBy({
      by: ["planId"],
      where: { status: { in: ["ACTIVE", "TRIAL"] } },
      _count: { _all: true },
    }),
    prisma.integrationInboxEvent.findFirst({
      where: { processingStatus: "PROCESSED" },
      orderBy: { processedAt: "desc" },
      select: { eventType: true, processedAt: true },
    }),
    prisma.integrationInboxEvent.findFirst({
      where: { processingStatus: "FAILED" },
      orderBy: { receivedAt: "desc" },
      select: { eventType: true, receivedAt: true, errorMessage: true },
    }),
    prisma.integrationInboxEvent.count({
      where: { processingStatus: { in: ["PENDING", "PROCESSING"] } },
    }),
  ]);

  const countMap = new Map(subsByPlan.map((row) => [row.planId, row._count._all]));
  const planDistribution = plans.map((plan) => ({
    code: plan.code,
    nameAr: plan.nameAr,
    nameEn: plan.nameEn,
    count: countMap.get(plan.id) ?? 0,
  }));

  return NextResponse.json({
    clinics: {
      total: totalClinics,
      active: activeClinics,
      suspended: suspendedClinics,
      trial: trialClinics,
      pending: pendingClinics,
      newLast30d: newClinicsLast30d,
    },
    users: {
      total: totalUsers,
      owners: ownersCount,
      doctors: doctorsCount,
      receptionists: receptionistsCount,
      staff: staffCount,
    },
    subscriptions: {
      active: activeSubs,
      trial: trialSubs,
      expired: expiredSubs,
      suspended: suspendedSubs,
    },
    requests: {
      new: newRequests,
      inReview: inReviewRequests,
    },
    planDistribution,
    integration: {
      webhookSecretConfigured: Boolean(
        process.env.SURIIX_CLINIC_WEBHOOK_SECRET?.trim() ||
          process.env.SURIIX_WEBHOOK_SECRET?.trim()
      ),
      pendingEventsCount,
      lastSuccessEvent,
      lastFailedEvent,
    },
  });
}
