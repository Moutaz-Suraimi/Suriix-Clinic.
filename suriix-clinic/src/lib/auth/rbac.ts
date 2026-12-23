import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { getCurrentSession, type ActiveSession, type AuthenticatedUser } from "./session";

export type ClinicPermission =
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
  | "users.manage";

const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, ClinicPermission[]> = {
  SUPER_ADMIN: [],
  CLINIC_OWNER: [
    "patients.read",
    "patients.write",
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
    "appointments.manage",
    "queue.manage",
    "queue.call",
    "billing.manage",
    "reports.read",
    "settings.manage",
    "users.manage",
  ],
  DOCTOR: [
    "patients.read",
    "patients.write",
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
    "appointments.manage",
    "queue.call",
    "reports.read",
  ],
  RECEPTIONIST: [
    "patients.read",
    "patients.write",
    "appointments.manage",
    "queue.manage",
    "billing.manage",
  ],
  STAFF: ["patients.read", "appointments.manage"],
};

/**
 * Receptionists and non-doctor staff are STRICTLY prevented from clinical actions
 * (diagnoses, prescriptions, medical records) even if flexible permissions are edited.
 */
const DOCTOR_ONLY_PERMISSIONS = new Set<ClinicPermission>([
  "medical_records.write",
  "prescriptions.create",
  "prescriptions.approve",
]);

export function hasPermission(user: AuthenticatedUser, permission: ClinicPermission): boolean {
  if (user.role === "SUPER_ADMIN") return false; // Platform panel is separated from clinic operations.

  if (DOCTOR_ONLY_PERMISSIONS.has(permission)) {
    if (user.role !== "DOCTOR" && user.role !== "CLINIC_OWNER") {
      return false;
    }
  }

  if (DEFAULT_ROLE_PERMISSIONS[user.role].includes(permission)) {
    return true;
  }

  // Flexible clinic-assigned permissions stored on the User record.
  return user.permissions.includes(permission);
}

/**
 * Strict tenant isolation check: verifies a record's clinicId matches the authenticated user's clinicId.
 */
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
