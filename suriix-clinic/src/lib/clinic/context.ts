import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";

export interface ClinicPlanFeatures {
  patients: boolean;
  appointments: boolean;
  prescriptions: boolean;
  queue: boolean;
  billing: boolean;
  reports: boolean;
  auditTrail: boolean;
  /// Enterprise multi-branch UI is intentionally disabled until explicitly implemented.
  multiBranch: boolean;
}

export interface ClinicPlanLimits {
  maxDoctors: number;
  maxStaff: number;
  maxUsers: number;
  maxBranches: number;
}

export interface ActiveClinicContext {
  clinic: {
    id: string;
    slug: string;
    nameAr: string;
    nameEn: string | null;
    specialtyAr: string;
    specialtyEn: string | null;
    addressAr: string | null;
    addressEn: string | null;
    phone: string | null;
    email: string | null;
    logoUrl: string | null;
    status: string;
    multiBranchEnabled: boolean;
  };
  subscription: {
    id: string;
    status: string;
    billingCycle: string;
    startsAt: string;
    endsAt: string;
  } | null;
  plan: {
    code: string;
    nameAr: string;
    nameEn: string;
    limits: ClinicPlanLimits;
    features: ClinicPlanFeatures;
  };
}

const DEFAULT_BASIC_FEATURES: ClinicPlanFeatures = {
  patients: true,
  appointments: true,
  prescriptions: true,
  queue: true,
  billing: true,
  reports: false,
  auditTrail: false,
  multiBranch: false,
};

const DEFAULT_BASIC_LIMITS: ClinicPlanLimits = {
  maxDoctors: 2,
  maxStaff: 3,
  maxUsers: 5,
  maxBranches: 1,
};

function parseFeatures(raw: unknown): ClinicPlanFeatures {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_BASIC_FEATURES;
  }
  const obj = raw as Record<string, unknown>;
  return {
    patients: obj.patients !== false,
    appointments: obj.appointments !== false,
    prescriptions: obj.prescriptions !== false,
    queue: obj.queue !== false,
    billing: obj.billing !== false,
    reports: Boolean(obj.reports),
    auditTrail: Boolean(obj.auditTrail),
    // Never advertise Enterprise multi-branch as completed before implementation.
    multiBranch: false,
  };
}

/**
 * Loads clinic profile, latest active/trial subscription, and plan features/limits
 * strictly using columns already present in `init_suriix_clinic`.
 */
export async function getActiveClinicContext(
  clinicId: string
): Promise<ActiveClinicContext | null> {
  if (!isDatabaseConfigured()) return null;

  const clinic = await prisma.clinic.findUnique({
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
      logoUrl: true,
      status: true,
      multiBranchEnabled: true,
      subscriptions: {
        where: {
          status: { in: ["ACTIVE", "TRIAL"] },
        },
        orderBy: { endsAt: "desc" },
        take: 1,
        select: {
          id: true,
          status: true,
          billingCycle: true,
          startsAt: true,
          endsAt: true,
          plan: {
            select: {
              code: true,
              nameAr: true,
              nameEn: true,
              maxDoctors: true,
              maxStaff: true,
              maxUsers: true,
              maxBranches: true,
              features: true,
            },
          },
        },
      },
    },
  });

  if (!clinic) return null;

  const activeSub = clinic.subscriptions[0] ?? null;
  const plan = activeSub?.plan ?? null;

  return {
    clinic: {
      id: clinic.id,
      slug: clinic.slug,
      nameAr: clinic.nameAr,
      nameEn: clinic.nameEn,
      specialtyAr: clinic.specialtyAr,
      specialtyEn: clinic.specialtyEn,
      addressAr: clinic.addressAr,
      addressEn: clinic.addressEn,
      phone: clinic.phone,
      email: clinic.email,
      logoUrl: clinic.logoUrl,
      status: clinic.status,
      multiBranchEnabled: clinic.multiBranchEnabled,
    },
    subscription: activeSub
      ? {
          id: activeSub.id,
          status: activeSub.status,
          billingCycle: activeSub.billingCycle,
          startsAt: activeSub.startsAt.toISOString(),
          endsAt: activeSub.endsAt.toISOString(),
        }
      : null,
    plan: plan
      ? {
          code: plan.code,
          nameAr: plan.nameAr,
          nameEn: plan.nameEn,
          limits: {
            maxDoctors: plan.maxDoctors,
            maxStaff: plan.maxStaff,
            maxUsers: plan.maxUsers,
            maxBranches: plan.maxBranches,
          },
          features: parseFeatures(plan.features),
        }
      : {
          code: "basic",
          nameAr: "Basic — الأساسية",
          nameEn: "Basic",
          limits: DEFAULT_BASIC_LIMITS,
          features: DEFAULT_BASIC_FEATURES,
        },
  };
}

/**
 * Enforces plan seat limits server-side before creating a new clinic user.
 */
export async function checkClinicUserPlanLimit(
  clinicId: string,
  newRole: "DOCTOR" | "RECEPTIONIST" | "STAFF"
): Promise<{ allowed: true } | { allowed: false; code: string; message: string }> {
  const ctx = await getActiveClinicContext(clinicId);
  if (!ctx) {
    return {
      allowed: false,
      code: "CLINIC_NOT_FOUND",
      message: "Clinic record not found.",
    };
  }

  const [totalUsers, doctorsCount, staffCount] = await Promise.all([
    prisma.user.count({ where: { clinicId, isActive: true } }),
    prisma.user.count({
      where: { clinicId, isActive: true, role: { in: ["DOCTOR", "CLINIC_OWNER"] } },
    }),
    prisma.user.count({
      where: { clinicId, isActive: true, role: { in: ["RECEPTIONIST", "STAFF"] } },
    }),
  ]);

  if (totalUsers >= ctx.plan.limits.maxUsers) {
    return {
      allowed: false,
      code: "PLAN_MAX_USERS_REACHED",
      message: `Plan limit reached (${ctx.plan.limits.maxUsers} active users). Upgrade your plan to add more accounts.`,
    };
  }

  if (newRole === "DOCTOR" && doctorsCount >= ctx.plan.limits.maxDoctors) {
    return {
      allowed: false,
      code: "PLAN_MAX_DOCTORS_REACHED",
      message: `Plan limit reached (${ctx.plan.limits.maxDoctors} doctors). Upgrade your plan to add more doctors.`,
    };
  }

  if (
    (newRole === "RECEPTIONIST" || newRole === "STAFF") &&
    staffCount >= ctx.plan.limits.maxStaff
  ) {
    return {
      allowed: false,
      code: "PLAN_MAX_STAFF_REACHED",
      message: `Plan limit reached (${ctx.plan.limits.maxStaff} staff members). Upgrade your plan to add more staff.`,
    };
  }

  return { allowed: true };
}
