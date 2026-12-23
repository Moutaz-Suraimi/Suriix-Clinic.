import { redirect } from "next/navigation";
import { getCurrentSession, type ActiveSession } from "./session";

/**
 * Server Component guard: requires a valid, non-expired, non-revoked database session.
 * Redirects unauthenticated users to `/login`.
 */
export async function requirePageAuth(): Promise<ActiveSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Server Component guard: strictly restricts `/admin` pages to SUPER_ADMIN accounts.
 */
export async function requirePageSuperAdmin(): Promise<ActiveSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (session.user.role !== "SUPER_ADMIN") {
    redirect("/");
  }
  return session;
}

/**
 * Server Component guard: restricts clinic pages to clinic-bound accounts.
 * Redirects SUPER_ADMIN accounts to the platform admin area.
 */
export async function requirePageClinicUser(): Promise<{
  session: ActiveSession;
  clinicId: string;
}> {
  const session = await requirePageAuth();
  if (session.user.role === "SUPER_ADMIN" || !session.user.clinicId) {
    redirect("/admin");
  }
  return { session, clinicId: session.user.clinicId };
}
