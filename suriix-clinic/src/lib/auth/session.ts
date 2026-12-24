import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { UserRole } from "@prisma/client";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";

export const SESSION_COOKIE_NAME = "suriix_session";
export const LAST_ACTIVE_COOKIE_NAME = "suriix_last_active";
export const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_TTL_DAYS = 7;

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  role: UserRole;
  clinicId: string | null;
  clinicNameAr: string | null;
  clinicNameEn: string | null;
  permissions: string[];
  isActive: boolean;
}

export interface ActiveSession {
  sessionId: string;
  user: AuthenticatedUser;
  expiresAt: Date;
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function getSessionTtlMs(): number {
  const raw = Number(process.env.SESSION_TTL_DAYS ?? DEFAULT_TTL_DAYS);
  const days = Number.isFinite(raw) && raw > 0 && raw <= 90 ? raw : DEFAULT_TTL_DAYS;
  return days * 24 * 60 * 60 * 1000;
}

export async function createSession(params: {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + getSessionTtlMs());

  await prisma.session.create({
    data: {
      userId: params.userId,
      tokenHash,
      expiresAt,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    },
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  cookieStore.set(LAST_ACTIVE_COOKIE_NAME, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
  cookieStore.set(LAST_ACTIVE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

export async function getRawSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * Resolves the active database session for the current request.
 * Returns null if database is not configured, cookie is missing, expired, revoked,
 * or the user account is inactive.
 */
export async function getCurrentSession(): Promise<ActiveSession | null> {
  await connection();

  if (!isDatabaseConfigured()) {
    return null;
  }

  const rawToken = await getRawSessionToken();
  if (!rawToken) {
    return null;
  }

  // Enforce 5-minute idle timeout server-side using the HttpOnly activity cookie.
  const cookieStore = await cookies();
  const lastActiveRaw = cookieStore.get(LAST_ACTIVE_COOKIE_NAME)?.value;
  if (lastActiveRaw) {
    const lastActive = Number(lastActiveRaw);
    if (Number.isFinite(lastActive) && Date.now() - lastActive > IDLE_TIMEOUT_MS) {
      return null;
    }
  }

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          role: true,
          clinicId: true,
          permissions: true,
          isActive: true,
          clinic: {
            select: {
              id: true,
              nameAr: true,
              nameEn: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  if (!session.user.isActive) return null;

  // Non-super-admin users must belong to an active/trial clinic.
  if (session.user.role !== "SUPER_ADMIN") {
    if (!session.user.clinicId || !session.user.clinic) return null;
    if (session.user.clinic.status === "SUSPENDED") return null;
  }

  return {
    sessionId: session.id,
    expiresAt: session.expiresAt,
    user: {
      id: session.user.id,
      username: session.user.username,
      email: session.user.email,
      fullName: session.user.fullName,
      role: session.user.role,
      clinicId: session.user.clinicId,
      clinicNameAr: session.user.clinic?.nameAr ?? null,
      clinicNameEn: session.user.clinic?.nameEn ?? null,
      permissions: session.user.permissions,
      isActive: session.user.isActive,
    },
  };
}

export async function revokeCurrentSession(): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  const rawToken = await getRawSessionToken();
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const existing = await prisma.session.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true },
  });

  if (existing) {
    await prisma.session.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    return existing.userId;
  }
  return null;
}
