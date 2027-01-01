export type PlanSpecialtyTrack = "general" | "dental" | "aesthetics" | "multi";

export interface PlanFeaturesConfig {
  patients: boolean;
  appointments: boolean;
  prescriptions: boolean;
  queue: boolean;
  billing: boolean;
  reports: boolean;
  auditTrail: boolean;
  multiBranch: boolean;
  specialtyTrack?: PlanSpecialtyTrack;
}

export interface ApprovedPlanDefinition {
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  maxDoctors: number;
  maxStaff: number;
  maxUsers: number;
  maxBranches: number;
  sortOrder: number;
  features: PlanFeaturesConfig;
}

/**
 * Single source of truth for all approved Suriix Clinic plans.
 * Must stay aligned with Suriix.com plan codes and SURIIX_CLINIC_PLANS.md.
 */
export const APPROVED_CLINIC_PLANS: readonly ApprovedPlanDefinition[] = [
  // --- Core backward-compatible plans ---
  {
    code: "basic",
    nameAr: "Basic — الأساسية",
    nameEn: "Basic",
    descriptionAr: "مناسبة للعيادات الصغيرة ذات الفرع الواحد.",
    descriptionEn: "Built for small single-branch clinics.",
    monthlyPrice: 199,
    yearlyPrice: 1990,
    currency: "SAR",
    maxDoctors: 2,
    maxStaff: 3,
    maxUsers: 5,
    maxBranches: 1,
    sortOrder: 1,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: false,
      auditTrail: false,
      multiBranch: false,
      specialtyTrack: "general",
    },
  },
  {
    code: "professional",
    nameAr: "Professional — الاحترافية",
    nameEn: "Professional",
    descriptionAr: "للعيادات المتوسطة مع حدود استخدام أعلى وتقارير متقدمة.",
    descriptionEn: "For growing clinics with higher limits and reports.",
    monthlyPrice: 449,
    yearlyPrice: 4490,
    currency: "SAR",
    maxDoctors: 8,
    maxStaff: 12,
    maxUsers: 20,
    maxBranches: 1,
    sortOrder: 2,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "general",
    },
  },
  {
    code: "enterprise",
    nameAr: "Enterprise — المؤسسات",
    nameEn: "Enterprise",
    descriptionAr: "للمراكز الطبية الكبيرة مع قابلية تفعيل الفروع المتعددة مستقبلاً.",
    descriptionEn: "For larger medical centers with optional multi-branch capability.",
    monthlyPrice: 999,
    yearlyPrice: 9990,
    currency: "SAR",
    maxDoctors: 50,
    maxStaff: 100,
    maxUsers: 150,
    maxBranches: 10,
    sortOrder: 3,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "multi",
    },
  },

  // --- Group A: Solo clinics (1 doctor + 1 receptionist) ---
  {
    code: "solo-general",
    nameAr: "عيادة عامة — طبيب واستقبال",
    nameEn: "Solo General Clinic",
    descriptionAr: "مناسبة للعيادات الفردية (طب عام، باطنية، أطفال) بطبيب واحد وموظف استقبال واحد.",
    descriptionEn: "For solo general clinics with 1 doctor and 1 receptionist.",
    monthlyPrice: 129,
    yearlyPrice: 1290,
    currency: "SAR",
    maxDoctors: 1,
    maxStaff: 1,
    maxUsers: 2,
    maxBranches: 1,
    sortOrder: 10,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: false,
      auditTrail: false,
      multiBranch: false,
      specialtyTrack: "general",
    },
  },
  {
    code: "dental-solo",
    nameAr: "عيادة أسنان — طبيب واستقبال",
    nameEn: "Dental Solo Clinic",
    descriptionAr: "مخصصة لعيادات الأسنان الفردية بطبيب أسنان واحد وموظف استقبال واحد.",
    descriptionEn: "Tailored for solo dental clinics with 1 dentist and 1 receptionist.",
    monthlyPrice: 149,
    yearlyPrice: 1490,
    currency: "SAR",
    maxDoctors: 1,
    maxStaff: 1,
    maxUsers: 2,
    maxBranches: 1,
    sortOrder: 11,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: false,
      auditTrail: false,
      multiBranch: false,
      specialtyTrack: "dental",
    },
  },
  {
    code: "aesthetics-solo",
    nameAr: "عيادة تجميل وجلدية — طبيب واستقبال",
    nameEn: "Aesthetics Solo Clinic",
    descriptionAr: "مخصصة لعيادات الجلدية والتجميل الفردية بطبيب واحد وموظف استقبال واحد.",
    descriptionEn: "Tailored for solo dermatology & aesthetics clinics with 1 doctor and 1 receptionist.",
    monthlyPrice: 169,
    yearlyPrice: 1690,
    currency: "SAR",
    maxDoctors: 1,
    maxStaff: 1,
    maxUsers: 2,
    maxBranches: 1,
    sortOrder: 12,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: false,
      auditTrail: false,
      multiBranch: false,
      specialtyTrack: "aesthetics",
    },
  },

  // --- Group B: Dual-specialty & medium clinics ---
  {
    code: "clinic-dual-specialty",
    nameAr: "عيادة تخصصين (مثل: أسنان + تجميل)",
    nameEn: "Dual-Specialty Clinic",
    descriptionAr: "مناسبة لعيادة تضم فئتين مختلفتين من الأطباء (مثل أسنان وتجميل) مع فريق استقبال.",
    descriptionEn: "For clinics combining two specialties (e.g. dental + aesthetics) with reception staff.",
    monthlyPrice: 249,
    yearlyPrice: 2490,
    currency: "SAR",
    maxDoctors: 2,
    maxStaff: 2,
    maxUsers: 4,
    maxBranches: 1,
    sortOrder: 20,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: false,
      auditTrail: false,
      multiBranch: false,
      specialtyTrack: "multi",
    },
  },
  {
    code: "dental-growth",
    nameAr: "عيادة أسنان متوسطة",
    nameEn: "Dental Growth Clinic",
    descriptionAr: "لعيادات الأسنان المتوسطة التي تضم عدة أطباء وموظفي استقبال وإداريين.",
    descriptionEn: "For growing dental clinics with multiple dentists, receptionists, and staff.",
    monthlyPrice: 349,
    yearlyPrice: 3490,
    currency: "SAR",
    maxDoctors: 4,
    maxStaff: 5,
    maxUsers: 9,
    maxBranches: 1,
    sortOrder: 21,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "dental",
    },
  },
  {
    code: "aesthetics-growth",
    nameAr: "عيادة تجميل وجلدية متوسطة",
    nameEn: "Aesthetics Growth Clinic",
    descriptionAr: "لعيادات الجلدية والتجميل والليزر المتوسطة مع عدة أطباء وموظفين وتقارير متقدمة.",
    descriptionEn: "For growing aesthetics, dermatology & laser clinics with multiple staff and reports.",
    monthlyPrice: 399,
    yearlyPrice: 3990,
    currency: "SAR",
    maxDoctors: 4,
    maxStaff: 6,
    maxUsers: 10,
    maxBranches: 1,
    sortOrder: 22,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "aesthetics",
    },
  },
  {
    code: "clinic-medium",
    nameAr: "عيادة متوسطة عامة",
    nameEn: "Medium General Clinic",
    descriptionAr: "مناسبة للعيادات المتوسطة من أي تخصص طبي حتى 6 أطباء و8 موظفين.",
    descriptionEn: "For medium clinics of any medical specialty up to 6 doctors and 8 staff.",
    monthlyPrice: 429,
    yearlyPrice: 4290,
    currency: "SAR",
    maxDoctors: 6,
    maxStaff: 8,
    maxUsers: 14,
    maxBranches: 1,
    sortOrder: 23,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "general",
    },
  },

  // --- Group C: Multi-specialty & large centers ---
  {
    code: "multi-specialty",
    nameAr: "مجمع عيادات متعددة التخصصات",
    nameEn: "Multi-Specialty Center",
    descriptionAr: "للمراكز التي تجمع عدة فئات وتخصصات طبية ضمن فرع واحد بصلاحيات وسجل تدقيق كامل.",
    descriptionEn: "For single-branch centers spanning multiple medical specialties.",
    monthlyPrice: 699,
    yearlyPrice: 6990,
    currency: "SAR",
    maxDoctors: 15,
    maxStaff: 25,
    maxUsers: 40,
    maxBranches: 1,
    sortOrder: 30,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "multi",
    },
  },
  {
    code: "dental-center",
    nameAr: "مركز أسنان متكامل",
    nameEn: "Dental Center",
    descriptionAr: "لمراكز الأسنان الكبرى التي تضم حتى 12 طبيباً و20 موظفاً.",
    descriptionEn: "For large dental centers with up to 12 dentists and 20 staff.",
    monthlyPrice: 649,
    yearlyPrice: 6490,
    currency: "SAR",
    maxDoctors: 12,
    maxStaff: 20,
    maxUsers: 32,
    maxBranches: 2,
    sortOrder: 31,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "dental",
    },
  },
  {
    code: "aesthetics-center",
    nameAr: "مركز تجميل وليزر متكامل",
    nameEn: "Aesthetics & Laser Center",
    descriptionAr: "لمراكز التجميل والليزر الكبرى التي تضم حتى 12 طبيباً و24 موظفاً.",
    descriptionEn: "For large aesthetics & laser centers with up to 12 doctors and 24 staff.",
    monthlyPrice: 729,
    yearlyPrice: 7290,
    currency: "SAR",
    maxDoctors: 12,
    maxStaff: 24,
    maxUsers: 36,
    maxBranches: 2,
    sortOrder: 32,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "aesthetics",
    },
  },
  {
    code: "medical-complex",
    nameAr: "مجمع طبي كبير (مؤسسات)",
    nameEn: "Enterprise Medical Complex",
    descriptionAr: "للمجمعات الطبية الكبرى التي تضم فئات أطباء متعددة مع قابلية تفعيل تعدد الفروع مستقبلاً.",
    descriptionEn: "For large enterprise medical complexes with optional future multi-branch expansion.",
    monthlyPrice: 1199,
    yearlyPrice: 11990,
    currency: "SAR",
    maxDoctors: 50,
    maxStaff: 100,
    maxUsers: 150,
    maxBranches: 10,
    sortOrder: 33,
    features: {
      patients: true,
      appointments: true,
      prescriptions: true,
      queue: true,
      billing: true,
      reports: true,
      auditTrail: true,
      multiBranch: false,
      specialtyTrack: "multi",
    },
  },
];

export function findApprovedPlanByCode(code?: string | null): ApprovedPlanDefinition | null {
  if (!code) return null;
  const normalized = code.trim().toLowerCase();
  return APPROVED_CLINIC_PLANS.find((plan) => plan.code === normalized) ?? null;
}

export function getSpecialtyLabelForTrack(track?: PlanSpecialtyTrack): {
  ar: string;
  en: string;
} {
  switch (track) {
    case "dental":
      return { ar: "عيادة أسنان", en: "Dental Clinic" };
    case "aesthetics":
      return { ar: "عيادة جلدية وتجميل", en: "Aesthetics & Dermatology Clinic" };
    case "multi":
      return { ar: "عيادة متعددة التخصصات", en: "Multi-Specialty Clinic" };
    default:
      return { ar: "عيادة عامة", en: "General Clinic" };
  }
}

export function buildOwnerPermissionsForFeatures(features?: Partial<PlanFeaturesConfig> | null): string[] {
  const perms = new Set<string>(["users.manage", "settings"]);
  if (features?.patients !== false) perms.add("patients");
  if (features?.appointments !== false) perms.add("appointments");
  if (features?.prescriptions !== false) perms.add("prescriptions");
  if (features?.queue !== false) perms.add("queue");
  if (features?.billing !== false) perms.add("billing");
  if (features?.reports) perms.add("reports");
  if (features?.auditTrail) perms.add("audit.read");
  return Array.from(perms);
}
