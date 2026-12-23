import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { getCurrentSession, type ActiveSession, type AuthenticatedUser } from "./session";

export type ClinicPermission =
  // Legacy / broad module keys (kept for full backward compatibility)
  | "patients.read"
  | "patients.write"
  | "medical_records.write"
  | "prescriptions.create"
  | "prescriptions.approve"
  | "appointments.manage"
  | "queue.manage"
  | "queue.call"
  | "billing.manage"
  | "reports.read"
  | "settings.manage"
  | "users.manage"
  // Granular permissions
  | "patients.create"
  | "patients.update"
  | "patients.archive"
  | "appointments.read"
  | "appointments.create"
  | "appointments.update"
  | "appointments.cancel"
  | "queue.read"
  | "queue.add"
  | "queue.update"
  | "queue.checkin"
  | "billing.invoices.read"
  | "billing.invoices.create"
  | "billing.payments.read"
  | "billing.payments.create"
  | "billing.reports.read"
  | "medical_records.read"
  | "medical_records.visits.read"
  | "permissions.manage"
  | "audit.read";

export interface PermissionDefinition {
  key: ClinicPermission;
  labelAr: string;
  labelEn: string;
  doctorOnly?: boolean;
  ownerOnly?: boolean;
}

export interface PermissionGroupDefinition {
  id: string;
  titleAr: string;
  titleEn: string;
  permissions: PermissionDefinition[];
}

export const PERMISSION_GROUPS: PermissionGroupDefinition[] = [
  {
    id: "patients",
    titleAr: "المرضى",
    titleEn: "Patients",
    permissions: [
      { key: "patients.read", labelAr: "عرض المرضى", labelEn: "View patients" },
      { key: "patients.create", labelAr: "إضافة مريض", labelEn: "Add patient" },
      { key: "patients.update", labelAr: "تعديل بيانات المريض", labelEn: "Edit patient info" },
      { key: "patients.archive", labelAr: "أرشفة/حذف المريض", labelEn: "Archive patient" },
    ],
  },
  {
    id: "appointments",
    titleAr: "المواعيد",
    titleEn: "Appointments",
    permissions: [
      { key: "appointments.read", labelAr: "عرض المواعيد", labelEn: "View appointments" },
      { key: "appointments.create", labelAr: "إنشاء موعد", labelEn: "Create appointment" },
      { key: "appointments.update", labelAr: "تعديل موعد", labelEn: "Update appointment" },
      { key: "appointments.cancel", labelAr: "إلغاء موعد", labelEn: "Cancel appointment" },
    ],
  },
  {
    id: "queue",
    titleAr: "طابور الانتظار",
    titleEn: "Waiting Queue",
    permissions: [
      { key: "queue.read", labelAr: "عرض الطابور", labelEn: "View queue" },
      { key: "queue.add", labelAr: "إضافة مريض للطابور", labelEn: "Add to queue" },
      { key: "queue.update", labelAr: "تعديل حالة الانتظار", labelEn: "Update queue status" },
      { key: "queue.checkin", labelAr: "تسجيل وصول المريض", labelEn: "Check in patient" },
      { key: "queue.call", labelAr: "استدعاء المرضى", labelEn: "Call patients" },
    ],
  },
  {
    id: "finance",
    titleAr: "المالية",
    titleEn: "Finance",
    permissions: [
      { key: "billing.invoices.read", labelAr: "عرض الفواتير", labelEn: "View invoices" },
      { key: "billing.invoices.create", labelAr: "إنشاء فاتورة", labelEn: "Create invoice" },
      { key: "billing.payments.read", labelAr: "عرض المدفوعات", labelEn: "View payments" },
      { key: "billing.payments.create", labelAr: "تسجيل دفعة", labelEn: "Record payment" },
      { key: "billing.reports.read", labelAr: "عرض التقارير المالية", labelEn: "View financial reports" },
    ],
  },
  {
    id: "medical",
    titleAr: "السجلات الطبية",
    titleEn: "Medical Records",
    permissions: [
      { key: "medical_records.read", labelAr: "عرض الملفات الطبية", labelEn: "View medical files", doctorOnly: true },
      { key: "medical_records.visits.read", labelAr: "عرض الزيارات والتشخيصات", labelEn: "View visits & diagnoses", doctorOnly: true },
      { key: "medical_records.write", labelAr: "إنشاء زيارة طبية", labelEn: "Create medical visit", doctorOnly: true },
      { key: "prescriptions.create", labelAr: "كتابة وصفة طبية", labelEn: "Write prescription", doctorOnly: true },
      { key: "prescriptions.approve", labelAr: "اعتماد وصفة طبية", labelEn: "Approve prescription", doctorOnly: true },
    ],
  },
  {
    id: "management",
    titleAr: "إدارة العيادة",
    titleEn: "Clinic Management",
    permissions: [
      { key: "users.manage", labelAr: "إدارة الموظفين", labelEn: "Manage staff", ownerOnly: true },
      { key: "permissions.manage", labelAr: "إدارة الصلاحيات", labelEn: "Manage permissions", ownerOnly: true },
      { key: "settings.manage", labelAr: "تعديل إعدادات العيادة", labelEn: "Edit clinic settings", ownerOnly: true },
      { key: "reports.read", labelAr: "عرض التقارير", labelEn: "View reports" },
      { key: "audit.read", labelAr: "عرض سجل العمليات", labelEn: "View audit logs", ownerOnly: true },
    ],
  },
];

export const ALL_VALID_PERMISSIONS = new Set<string>(
  PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.key)).concat([
    "patients.write",
    "appointments.manage",
    "queue.manage",
    "billing.manage",
  ])
);

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, ClinicPermission[]> = {
  SUPER_ADMIN: [],
  CLINIC_OWNER: [
    "patients.read",
    "patients.write",
    "patients.create",
    "patients.update",
    "patients.archive",
    "appointments.manage",
    "appointments.read",
    "appointments.create",
    "appointments.update",
    "appointments.cancel",
    "queue.manage",
    "queue.read",
    "queue.add",
    "queue.update",
    "queue.checkin",
    "queue.call",
    "billing.manage",
    "billing.invoices.read",
    "billing.invoices.create",
    "billing.payments.read",
    "billing.payments.create",
    "billing.reports.read",
    "medical_records.read",
    "medical_records.visits.read",
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
    "reports.read",
    "settings.manage",
    "users.manage",
    "permissions.manage",
    "audit.read",
  ],
  DOCTOR: [
    "patients.read",
    "patients.write",
    "patients.create",
    "patients.update",
    "medical_records.read",
    "medical_records.visits.read",
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
    "appointments.manage",
    "appointments.read",
    "appointments.update",
    "queue.read",
    "queue.call",
    "reports.read",
  ],
  RECEPTIONIST: [
    "patients.read",
    "patients.write",
    "patients.create",
    "patients.update",
    "appointments.manage",
    "appointments.read",
    "appointments.create",
    "appointments.update",
    "appointments.cancel",
    "queue.manage",
    "queue.read",
    "queue.add",
    "queue.update",
    "queue.checkin",
    "billing.manage",
    "billing.invoices.read",
    "billing.invoices.create",
    "billing.payments.read",
    "billing.payments.create",
  ],
  STAFF: ["patients.read", "appointments.read", "queue.read"],
};

/**
 * Receptionists and non-doctor staff are STRICTLY prevented from clinical actions
 * (diagnoses, prescriptions, medical records) even if flexible permissions are edited.
 */
export const DOCTOR_ONLY_PERMISSIONS = new Set<string>([
  "medical_records.read",
  "medical_records.visits.read",
  "medical_records.write",
  "prescriptions.create",
  "prescriptions.approve",
]);

/**
 * Only the clinic owner can manage accounts, permissions, clinic settings, or audit logs.
 */
export const OWNER_ONLY_PERMISSIONS = new Set<string>([
  "users.manage",
  "permissions.manage",
  "settings.manage",
  "audit.read",
]);

/**
 * Maps granular permissions to broad legacy equivalents so existing API checks stay consistent.
 */
const PERMISSION_ALIASES: Partial<Record<ClinicPermission, ClinicPermission[]>> = {
  "patients.write": ["patients.create", "patients.update"],
  "appointments.manage": ["appointments.create", "appointments.update", "appointments.cancel"],
  "queue.manage": ["queue.add", "queue.update", "queue.checkin"],
  "billing.manage": ["billing.invoices.create", "billing.payments.create"],
};

export function sanitizePermissionsForRole(
  role: UserRole,
  requested: string[]
): string[] {
  const unique = Array.from(new Set(requested)).filter((p) =>
    ALL_VALID_PERMISSIONS.has(p)
  );
  if (role === "CLINIC_OWNER") return unique;

  const withoutOwner = unique.filter((p) => !OWNER_ONLY_PERMISSIONS.has(p));
  if (role === "DOCTOR") return withoutOwner;

  // Receptionist and Staff never receive clinical permissions.
  return withoutOwner.filter((p) => !DOCTOR_ONLY_PERMISSIONS.has(p));
}

export function hasPermission(user: AuthenticatedUser, permission: ClinicPermission): boolean {
  if (user.role === "SUPER_ADMIN") return false;

  if (DOCTOR_ONLY_PERMISSIONS.has(permission)) {
    if (user.role !== "DOCTOR" && user.role !== "CLINIC_OWNER") {
      return false;
    }
  }

  if (OWNER_ONLY_PERMISSIONS.has(permission)) {
    if (user.role !== "CLINIC_OWNER") {
      return false;
    }
  }

  if (DEFAULT_ROLE_PERMISSIONS[user.role].includes(permission)) {
    return true;
  }

  if (user.permissions.includes(permission)) {
    return true;
  }

  const aliases = PERMISSION_ALIASES[permission];
  if (aliases && aliases.some((a) => user.permissions.includes(a))) {
    return true;
  }

  return false;
}

/**
 * Returns the landing dashboard route strictly matched to the authenticated user's role.
 */
export function getHomeRouteForUser(user: Pick<AuthenticatedUser, "role" | "permissions">): string {
  switch (user.role) {
    case "SUPER_ADMIN":
      return "/admin";
    case "CLINIC_OWNER":
      return "/";
    case "DOCTOR":
      return "/doctor";
    case "RECEPTIONIST":
      return "/reception";
    case "STAFF": {
      if (user.permissions.includes("queue.read") || user.permissions.includes("queue.manage")) {
        return "/queue";
      }
      if (user.permissions.includes("appointments.read") || user.permissions.includes("appointments.manage")) {
        return "/appointments";
      }
      if (user.permissions.includes("patients.read")) {
        return "/patients";
      }
      if (user.permissions.includes("billing.invoices.read") || user.permissions.includes("billing.manage")) {
        return "/billing";
      }
      return "/";
    }
  }
}

export function assertSameClinic(user: AuthenticatedUser, targetClinicId: string): boolean {
  if (user.role === "SUPER_ADMIN") return false;
  return Boolean(user.clinicId && user.clinicId === targetClinicId);
}

export async function requireApiAuth(): Promise<
  { session: ActiveSession; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export async function requireApiSuperAdmin(): Promise<
  { session: ActiveSession; error?: never } | { session?: never; error: NextResponse }
> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  if (auth.session.user.role !== "SUPER_ADMIN") {
    return {
      error: NextResponse.json(
        { error: "FORBIDDEN", message: "Super Admin access required." },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export async function requireApiClinicUser(
  requiredPermission?: ClinicPermission
): Promise<
  | { session: ActiveSession; clinicId: string; error?: never }
  | { session?: never; clinicId?: never; error: NextResponse }
> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  const { user } = auth.session;
  if (user.role === "SUPER_ADMIN" || !user.clinicId) {
    return {
      error: NextResponse.json(
        { error: "FORBIDDEN", message: "Clinic account access required." },
        { status: 403 }
      ),
    };
  }

  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    return {
      error: NextResponse.json(
        { error: "FORBIDDEN", message: "Insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }

  return { session: auth.session, clinicId: user.clinicId };
}
