import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/auth/audit";

const requestSchema = z.object({
  clinicName: z.string().trim().min(2).max(160),
  facilityType: z.string().trim().min(2).max(100),
  specialty: z.string().trim().min(2).max(120),
  facilitySize: z.string().trim().min(1).max(80),
  doctorsCount: z.coerce.number().int().min(1).max(500),
  staffCount: z.coerce.number().int().min(0).max(1000),
  branchesCount: z.coerce.number().int().min(1).max(200).default(1),
  contactName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
  email: z.string().trim().email().max(160),
  requestedPlan: z.enum(["basic", "professional", "enterprise"]),
  notes: z.string().trim().max(1200).optional(),
});

/**
 * Public endpoint for submitting a clinic subscription request from the Suriix site.
 */
export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "DATABASE_NOT_CONFIGURED",
        message: "PostgreSQL DATABASE_URL is not configured on this server yet.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const created = await prisma.subscriptionRequest.create({
    data: {
      clinicName: data.clinicName,
      facilityType: data.facilityType,
      specialty: data.specialty,
      facilitySize: data.facilitySize,
      doctorsCount: data.doctorsCount,
      staffCount: data.staffCount,
      branchesCount: data.branchesCount,
      contactName: data.contactName,
      phone: data.phone,
      email: data.email,
      requestedPlan: data.requestedPlan,
      notes: data.notes || null,
      status: "NEW",
    },
    select: {
      id: true,
      clinicName: true,
      requestedPlan: true,
      status: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    action: "SUBSCRIPTION_REQUEST_SUBMITTED",
    entityType: "SubscriptionRequest",
    entityId: created.id,
    metadata: {
      clinicName: created.clinicName,
      requestedPlan: created.requestedPlan,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
