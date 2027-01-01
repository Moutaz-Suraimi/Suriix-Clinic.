import { randomBytes } from "crypto";
import { NextResponse, connection } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";
import { hashPassword } from "@/lib/auth/password";
import { recordAuditLog } from "@/lib/auth/audit";

function buildClinicSlug(rawSlug: string | undefined, fallbackName: string): string {
  const source = (rawSlug && rawSlug.trim()) || fallbackName;
  const cleaned = source
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56);

  if (cleaned.length >= 2) {
    return cleaned;
  }
  return `clinic-${randomBytes(3).toString("hex")}`;
}

const createClinicSchema = z.object({
  nameAr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().max(160).optional(),
  slug: z.string().trim().max(80).optional(),
  specialtyAr: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  planCode: z.enum(["basic", "professional", "enterprise"]).default("basic"),
  ownerFullName: z.string().trim().min(2).max(120),
  ownerUsername: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/),
  ownerEmail: z.string().trim().email().optional().or(z.literal("")),
  ownerPassword: z.string().min(8).max(200),
});

export async function GET(request: Request) {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status")?.trim();
  const q = searchParams.get("q")?.trim();

  const clinics = await prisma.clinic.findMany({
    where: {
      ...(status && ["ACTIVE", "SUSPENDED", "TRIAL", "PENDING"].includes(status)
        ? { status: status as "ACTIVE" | "SUSPENDED" | "TRIAL" | "PENDING" }
        : {}),
      ...(q
        ? {
            OR: [
              { nameAr: { contains: q, mode: "insensitive" } },
              { nameEn: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
              { specialtyAr: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      specialtyAr: true,
      phone: true,
      email: true,
      status: true,
      multiBranchEnabled: true,
      createdAt: true,
      users: {
        select: {
          id: true,
          fullName: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
      subscriptions: {
        orderBy: { endsAt: "desc" },
        take: 1,
        select: {
          id: true,
          status: true,
          paymentStatus: true,
          billingCycle: true,
          priceSnapshot: true,
          currency: true,
          startsAt: true,
          endsAt: true,
          externalSubscriptionId: true,
          notes: true,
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
      },
    },
  });

  const formatted = clinics.map((c) => {
    const owner = c.users.find((u) => u.role === "CLINIC_OWNER") ?? null;
    const doctorsCount = c.users.filter((u) => u.role === "DOCTOR" && u.isActive).length;
    const staffCount = c.users.filter(
      (u) => (u.role === "RECEPTIONIST" || u.role === "STAFF") && u.isActive
    ).length;
    const sub = c.subscriptions[0] ?? null;

    return {
      id: c.id,
      slug: c.slug,
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      specialtyAr: c.specialtyAr,
      phone: c.phone,
      email: c.email,
      status: c.status,
      multiBranchEnabled: c.multiBranchEnabled,
      createdAt: c.createdAt,
      owner: owner
        ? {
            id: owner.id,
            fullName: owner.fullName,
            username: owner.username,
            email: owner.email,
          }
        : null,
      counts: {
        doctors: doctorsCount,
        staff: staffCount,
        totalActiveUsers: c.users.filter((u) => u.isActive).length,
      },
      subscription: sub
        ? {
            ...sub,
            priceSnapshot: Number(sub.priceSnapshot),
          }
        : null,
    };
  });

  return NextResponse.json({ clinics: formatted });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createClinicSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = Object.keys(parsed.error.flatten().fieldErrors);
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: `تحقق من الحقول التالية / Invalid fields: ${fieldErrors.join(", ")}`,
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const plan = await prisma.plan.findUnique({ where: { code: data.planCode } });
  if (!plan) {
    return NextResponse.json(
      { error: "PLAN_NOT_FOUND", message: "الباقة المختارة غير موجودة." },
      { status: 404 }
    );
  }

  // Auto-generate a clean unique slug when omitted or when colliding.
  let finalSlug = buildClinicSlug(data.slug, data.nameEn || data.nameAr);
  const existingSlug = await prisma.clinic.findUnique({
    where: { slug: finalSlug },
    select: { id: true },
  });
  if (existingSlug) {
    finalSlug = `${finalSlug}-${randomBytes(2).toString("hex")}`;
  }

  const existingUser = await prisma.user.findUnique({
    where: { username: data.ownerUsername },
    select: { id: true },
  });
  if (existingUser) {
    return NextResponse.json(
      {
        error: "USERNAME_EXISTS",
        message: "اسم مستخدم المالك مستخدم بالفعل. اختر اسماً آخر.",
      },
      { status: 409 }
    );
  }

  const now = new Date();
  const endsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    const clinic = await tx.clinic.create({
      data: {
        slug: finalSlug,
        nameAr: data.nameAr,
        nameEn: data.nameEn || null,
        specialtyAr: data.specialtyAr,
        phone: data.phone || null,
        email: data.email || null,
        status: "ACTIVE",
        multiBranchEnabled: false,
      },
    });

    const owner = await tx.user.create({
      data: {
        clinicId: clinic.id,
        username: data.ownerUsername,
        email: data.ownerEmail || null,
        fullName: data.ownerFullName,
        passwordHash: hashPassword(data.ownerPassword),
        role: "CLINIC_OWNER",
        permissions: [],
        isActive: true,
      },
      select: { id: true, username: true, fullName: true },
    });

    const subscription = await tx.subscription.create({
      data: {
        clinicId: clinic.id,
        planId: plan.id,
        billingCycle: "MONTHLY",
        status: "TRIAL",
        paymentStatus: "MANUAL_PENDING",
        priceSnapshot: plan.monthlyPrice,
        currency: plan.currency,
        startsAt: now,
        endsAt,
      },
      select: { id: true, status: true, endsAt: true },
    });

    return { clinic, owner, subscription };
  });

  await recordAuditLog({
    clinicId: created.clinic.id,
    actorUserId: auth.session.user.id,
    action: "ADMIN_CLINIC_CREATED",
    entityType: "Clinic",
    entityId: created.clinic.id,
    metadata: {
      slug: created.clinic.slug,
      planCode: data.planCode,
      ownerUsername: created.owner.username,
    },
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  return NextResponse.json(created, { status: 201 });
}
