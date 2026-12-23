import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import {
  getSuriixWebhookSecret,
  verifySuriixSignature,
  verifySuriixTimestamp,
} from "@/lib/integrations/suriix";
import { checkRateLimit } from "@/lib/integrations/rate-limit";

/**
 * Signed server-to-server clinic status lookup for Suriix.com.
 * Looks up by clinicId, slug, or externalCustomerId.
 * NEVER returns passwords, tokens, or patient/medical records.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ identifier: string }> }
) {
  await connection();

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = checkRateLimit(`suriix-clinic-status:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, code: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const secret = getSuriixWebhookSecret();
  if (!secret) {
    return NextResponse.json({ ok: false, code: "INTEGRATION_NOT_CONFIGURED" }, { status: 503 });
  }

  const { identifier } = await context.params;
  const timestamp = request.headers.get("x-suriix-timestamp") ?? "";
  const signature = request.headers.get("x-suriix-signature") ?? "";

  const tsCheck = verifySuriixTimestamp(timestamp);
  if (!tsCheck.ok) {
    return NextResponse.json(
      { ok: false, code: "INVALID_TIMESTAMP", error: tsCheck.reason },
      { status: 401 }
    );
  }

  const canonical = `GET:/api/integrations/suriix/clinics/${identifier}`;
  if (!verifySuriixSignature(timestamp, canonical, signature, secret)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SIGNATURE", error: "HMAC-SHA256 verification failed." },
      { status: 401 }
    );
  }

  const clinic = await prisma.clinic.findFirst({
    where: {
      OR: [
        { id: identifier },
        { slug: identifier },
        { externalCustomerId: identifier },
      ],
    },
    select: {
      id: true,
      slug: true,
      externalCustomerId: true,
      nameAr: true,
      nameEn: true,
      status: true,
      multiBranchEnabled: true,
      createdAt: true,
      users: {
        where: { isActive: true },
        select: { role: true },
      },
      subscriptions: {
        orderBy: { endsAt: "desc" },
        take: 1,
        select: {
          id: true,
          externalSubscriptionId: true,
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
            },
          },
        },
      },
    },
  });

  if (!clinic) {
    return NextResponse.json({ ok: false, code: "CLINIC_NOT_FOUND" }, { status: 404 });
  }

  const activeUsers = clinic.users;
  return NextResponse.json({
    ok: true,
    clinic: {
      id: clinic.id,
      slug: clinic.slug,
      externalCustomerId: clinic.externalCustomerId,
      nameAr: clinic.nameAr,
      nameEn: clinic.nameEn,
      status: clinic.status,
      multiBranchEnabled: clinic.multiBranchEnabled,
      createdAt: clinic.createdAt,
    },
    usage: {
      totalActiveUsers: activeUsers.length,
      doctors: activeUsers.filter((u) => u.role === "DOCTOR" || u.role === "CLINIC_OWNER").length,
      receptionists: activeUsers.filter((u) => u.role === "RECEPTIONIST").length,
      staff: activeUsers.filter((u) => u.role === "RECEPTIONIST" || u.role === "STAFF").length,
    },
    subscription: clinic.subscriptions[0] ?? null,
  });
}
