import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";

/**
 * Read-only operational subscription & plan seat usage monitor.
 * Commercial pricing and payments remain owned by Suriix.com.
 */
export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const subscriptions = await prisma.subscription.findMany({
    orderBy: { endsAt: "desc" },
    take: 200,
    select: {
      id: true,
      externalSubscriptionId: true,
      billingCycle: true,
      status: true,
      startsAt: true,
      endsAt: true,
      updatedAt: true,
      clinic: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          status: true,
          users: {
            where: { isActive: true },
            select: { role: true },
          },
        },
      },
      plan: {
        select: {
          code: true,
          nameAr: true,
          nameEn: true,
          maxDoctors: true,
          maxStaff: true,
          maxUsers: true,
        },
      },
    },
  });

  const rows = subscriptions.map((s) => {
    const doctorsUsed = s.clinic.users.filter(
      (u) => u.role === "DOCTOR" || u.role === "CLINIC_OWNER"
    ).length;
    const receptionUsed = s.clinic.users.filter((u) => u.role === "RECEPTIONIST").length;
    const staffUsed = s.clinic.users.filter(
      (u) => u.role === "RECEPTIONIST" || u.role === "STAFF"
    ).length;
    const totalUsed = s.clinic.users.length;
    const usagePct =
      s.plan.maxUsers > 0 ? Math.round((totalUsed / s.plan.maxUsers) * 100) : 0;

    return {
      id: s.id,
      syncSource: s.externalSubscriptionId ? "suriix_hub" : "direct",
      billingCycle: s.billingCycle,
      status: s.status,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      clinic: {
        id: s.clinic.id,
        nameAr: s.clinic.nameAr,
        nameEn: s.clinic.nameEn,
        slug: s.clinic.slug,
        status: s.clinic.status,
      },
      plan: s.plan,
      usage: {
        doctorsUsed,
        receptionUsed,
        staffUsed,
        totalUsed,
        usagePct,
        overLimit:
          totalUsed > s.plan.maxUsers ||
          doctorsUsed > s.plan.maxDoctors ||
          staffUsed > s.plan.maxStaff,
      },
    };
  });

  return NextResponse.json({ subscriptions: rows });
}
