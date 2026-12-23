/**
 * Synthetic placeholder data strictly for Phase 1 UI demonstration.
 * None of these entries represent real patients, clinicians, or medical records.
 *
 * Tenant model:
 * Each clinic account is isolated by `clinicId` (single-branch default).
 * To support multi-branch clinics in the future without rebuilding, an optional
 * `branchId?: string` can be introduced on tenant-scoped records later.
 */

export interface BilingualText {
  ar: string;
  en: string;
}

export interface TenantScoped {
  clinicId: string;
  /** Reserved for optional future multi-branch expansion (unused in single-branch mode). */
  branchId?: string;
}

export type AccessPermission = "appointments" | "patients" | "billing" | "reports" | "settings";

export interface DemoClinicProfile {
  clinicId: string;
  name: BilingualText;
  specialty: BilingualText;
  address: BilingualText;
  phone: string;
  email: string;
  workingDays: BilingualText;
  workingHours: string;
  activeRooms: number;
}

export interface DemoPatient extends TenantScoped {
  id: string;
  label: BilingualText;
  specialty: BilingualText;
  lastVisit: string;
  status: "active" | "followUp" | "inactive";
}

export interface DemoDoctor extends TenantScoped {
  id: string;
  name: BilingualText;
  specialty: BilingualText;
  schedule: BilingualText;
  permissions: AccessPermission[];
  status: "available" | "inSession" | "onLeave";
}

export interface DemoAppointment extends TenantScoped {
  id: string;
  patientCode: string;
  doctor: BilingualText;
  specialty: BilingualText;
  date: string;
  time: string;
  status: "scheduled" | "inProgress" | "completed" | "cancelled";
}

export interface DemoInvoice extends TenantScoped {
  id: string;
  accountCode: string;
  date: string;
  amount: number;
  status: "paid" | "pending" | "overdue";
}

export interface DemoWeeklyPoint {
  day: BilingualText;
  scheduled: number;
  completed: number;
}

export interface DemoNotification {
  id: string;
  title: BilingualText;
  time: BilingualText;
  read: boolean;
}

export const ACTIVE_DEMO_CLINIC_ID = "DEMO-CLINIC-001";

export const DEMO_CLINIC_PROFILE: DemoClinicProfile = {
  clinicId: ACTIVE_DEMO_CLINIC_ID,
  name: {
    ar: "عيادة Suriix النموذجية",
    en: "Suriix Demo Clinic",
  },
  specialty: {
    ar: "عيادة متعددة التخصصات (عام، باطنية، أسنان، جلدية)",
    en: "General & Specialty Clinic (Internal, Dental, Dermatology)",
  },
  address: {
    ar: "عنوان تجريبي — المدينة، الحي الرئيسي، المبنى 12",
    en: "Demo Address — City Center, Main District, Building 12",
  },
  phone: "+966 50 000 0000",
  email: "contact@demo-clinic.example",
  workingDays: {
    ar: "السبت – الخميس",
    en: "Saturday – Thursday",
  },
  workingHours: "09:00 – 21:00",
  activeRooms: 4,
};

export const DEMO_KPI_VALUES = {
  patients: 312,
  appointmentsToday: 18,
  doctorsOnDuty: 4,
  monthlyRevenue: 46800,
  billingCollected: 38200,
  billingPending: 8600,
  billingInvoices: 94,
  billingAverage: 498,
};

export const DEMO_WEEKLY_ACTIVITY: DemoWeeklyPoint[] = [
  { day: { ar: "السبت", en: "Sat" }, scheduled: 16, completed: 14 },
  { day: { ar: "الأحد", en: "Sun" }, scheduled: 22, completed: 20 },
  { day: { ar: "الإثنين", en: "Mon" }, scheduled: 19, completed: 17 },
  { day: { ar: "الثلاثاء", en: "Tue" }, scheduled: 24, completed: 21 },
  { day: { ar: "الأربعاء", en: "Wed" }, scheduled: 18, completed: 16 },
  { day: { ar: "الخميس", en: "Thu" }, scheduled: 21, completed: 19 },
  { day: { ar: "الجمعة", en: "Fri" }, scheduled: 0, completed: 0 },
];

export const DEMO_PATIENTS: DemoPatient[] = [
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-001",
    label: { ar: "ملف تجريبي #001", en: "Demo Profile #001" },
    specialty: { ar: "الباطنية", en: "Internal Medicine" },
    lastVisit: "2026-12-18",
    status: "active",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-002",
    label: { ar: "ملف تجريبي #002", en: "Demo Profile #002" },
    specialty: { ar: "طب الأسنان", en: "Dentistry" },
    lastVisit: "2026-12-16",
    status: "followUp",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-003",
    label: { ar: "ملف تجريبي #003", en: "Demo Profile #003" },
    specialty: { ar: "الجلدية", en: "Dermatology" },
    lastVisit: "2026-12-15",
    status: "active",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-004",
    label: { ar: "ملف تجريبي #004", en: "Demo Profile #004" },
    specialty: { ar: "طب الأطفال", en: "Pediatrics" },
    lastVisit: "2026-12-12",
    status: "followUp",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-005",
    label: { ar: "ملف تجريبي #005", en: "Demo Profile #005" },
    specialty: { ar: "الباطنية", en: "Internal Medicine" },
    lastVisit: "2026-12-08",
    status: "inactive",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-PT-006",
    label: { ar: "ملف تجريبي #006", en: "Demo Profile #006" },
    specialty: { ar: "العيون", en: "Ophthalmology" },
    lastVisit: "2026-12-20",
    status: "active",
  },
];

export const DEMO_DOCTORS: DemoDoctor[] = [
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-DR-01",
    name: { ar: "طبيب تجريبي A", en: "Demo Clinician A" },
    specialty: { ar: "الباطنية", en: "Internal Medicine" },
    schedule: { ar: "09:00 – 17:00", en: "09:00 – 17:00" },
    permissions: ["appointments", "patients", "reports", "settings"],
    status: "inSession",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-DR-02",
    name: { ar: "طبيب تجريبي B", en: "Demo Clinician B" },
    specialty: { ar: "طب الأسنان", en: "Dentistry" },
    schedule: { ar: "10:00 – 18:00", en: "10:00 – 18:00" },
    permissions: ["appointments", "patients"],
    status: "available",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-DR-03",
    name: { ar: "طبيب تجريبي C", en: "Demo Clinician C" },
    specialty: { ar: "الجلدية", en: "Dermatology" },
    schedule: { ar: "12:00 – 20:00", en: "12:00 – 20:00" },
    permissions: ["appointments", "patients", "billing"],
    status: "available",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-DR-04",
    name: { ar: "موظف استقبال تجريبي", en: "Demo Reception Staff" },
    specialty: { ar: "الاستقبال والمواعيد", en: "Front Desk" },
    schedule: { ar: "09:00 – 17:00", en: "09:00 – 17:00" },
    permissions: ["appointments", "billing"],
    status: "available",
  },
];

export const DEMO_APPOINTMENTS: DemoAppointment[] = [
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-101",
    patientCode: "DEMO-PT-001",
    doctor: { ar: "طبيب تجريبي A", en: "Demo Clinician A" },
    specialty: { ar: "الباطنية", en: "Internal Medicine" },
    date: "2026-12-22",
    time: "09:30",
    status: "completed",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-102",
    patientCode: "DEMO-PT-002",
    doctor: { ar: "طبيب تجريبي B", en: "Demo Clinician B" },
    specialty: { ar: "طب الأسنان", en: "Dentistry" },
    date: "2026-12-22",
    time: "10:15",
    status: "inProgress",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-103",
    patientCode: "DEMO-PT-003",
    doctor: { ar: "طبيب تجريبي C", en: "Demo Clinician C" },
    specialty: { ar: "الجلدية", en: "Dermatology" },
    date: "2026-12-22",
    time: "11:00",
    status: "scheduled",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-104",
    patientCode: "DEMO-PT-004",
    doctor: { ar: "طبيب تجريبي A", en: "Demo Clinician A" },
    specialty: { ar: "طب الأطفال", en: "Pediatrics" },
    date: "2026-12-22",
    time: "12:30",
    status: "scheduled",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-105",
    patientCode: "DEMO-PT-005",
    doctor: { ar: "طبيب تجريبي B", en: "Demo Clinician B" },
    specialty: { ar: "طب الأسنان", en: "Dentistry" },
    date: "2026-12-22",
    time: "14:00",
    status: "cancelled",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-APT-106",
    patientCode: "DEMO-PT-006",
    doctor: { ar: "طبيب تجريبي C", en: "Demo Clinician C" },
    specialty: { ar: "العيون", en: "Ophthalmology" },
    date: "2026-12-22",
    time: "15:15",
    status: "scheduled",
  },
];

export const DEMO_INVOICES: DemoInvoice[] = [
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-201",
    accountCode: "DEMO-PT-001",
    date: "2026-12-22",
    amount: 450,
    status: "paid",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-202",
    accountCode: "DEMO-PT-002",
    date: "2026-12-21",
    amount: 920,
    status: "pending",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-203",
    accountCode: "DEMO-PT-003",
    date: "2026-12-20",
    amount: 640,
    status: "paid",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-204",
    accountCode: "DEMO-PT-004",
    date: "2026-12-18",
    amount: 310,
    status: "overdue",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-205",
    accountCode: "DEMO-PT-005",
    date: "2026-12-17",
    amount: 780,
    status: "paid",
  },
  {
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    id: "DEMO-INV-206",
    accountCode: "DEMO-PT-006",
    date: "2026-12-16",
    amount: 550,
    status: "pending",
  },
];

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: "n-1",
    title: {
      ar: "بيئة العرض التجريبي جاهزة للفحص (وضع العيادة الواحدة)",
      en: "Demo preview workspace ready for review (single-clinic mode)",
    },
    time: { ar: "الآن", en: "Just now" },
    read: false,
  },
  {
    id: "n-2",
    title: {
      ar: "هيكل IndexedDB جاهز للتكامل المستقبلي دون إنترنت",
      en: "IndexedDB foundation prepared for future offline sync",
    },
    time: { ar: "منذ 15 د", en: "15m ago" },
    read: false,
  },
  {
    id: "n-3",
    title: {
      ar: "المرحلة القادمة: ربط PostgreSQL وPrisma مع عزل بيانات كل عيادة",
      en: "Next phase: PostgreSQL and Prisma integration with per-clinic isolation",
    },
    time: { ar: "منذ ساعة", en: "1h ago" },
    read: true,
  },
];
