import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import {
  BillingCycle,
  ClinicStatus,
  IntegrationEventStatus,
  PaymentStatus,
  Prisma,
  SubscriptionStatus,
  UserRole,
  type PrismaClient,
} from "@prisma/client";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import {
  buildOwnerPermissionsForFeatures,
  findApprovedPlanByCode,
  getSpecialtyLabelForTrack,
  type PlanFeaturesConfig,
} from "@/lib/plans/catalog";

export const SURIIX_EVENT_TYPES = [
  "CLINIC_CREATE",
  "SUBSCRIPTION_APPROVED",
  "PLAN_CHANGED",
  "SUBSCRIPTION_RENEWED",
  "SUBSCRIPTION_SUSPENDED",
  "SUBSCRIPTION_EXPIRED",
  "SUBSCRIPTION_CANCELLED",
  "SUBSCRIPTION_SYNC",
  "PLAN_SYNC",
] as const;

export type SuriixEventType = (typeof SURIIX_EVENT_TYPES)[number];

export const DEFAULT_MAX_TIMESTAMP_SKEW_SECONDS = 300; // ±5 minutes

export const suriixCustomerSchema = z.object({
  id: z.string().trim().min(1).max(120),
  fullName: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).nullable().optional(),
  companyName: z.string().trim().max(160).nullable().optional(),
  country: z.string().trim().max(80).nullable().optional(),
});

export const suriixPlanSchema = z.object({
  id: z.string().trim().max(120).optional(),
  code: z.string().trim().min(1).max(60),
  nameAr: z.string().trim().max(160).optional(),
  nameEn: z.string().trim().max(160).optional(),
  descriptionAr: z.string().trim().max(2000).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  billingCycle: z.string().trim().max(40).optional(),
  durationDays: z.number().int().positive().max(3650).optional(),
  price: z.number().nonnegative().max(100_000_000).optional(),
  monthlyPrice: z.number().nonnegative().max(100_000_000).optional(),
  yearlyPrice: z.number().nonnegative().max(100_000_000).optional(),
  currency: z.string().trim().min(3).max(10).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  usageLimits: z
    .object({
      maxDoctors: z.number().int().positive().max(10000).optional(),
      maxStaff: z.number().int().positive().max(10000).optional(),
      maxUsers: z.number().int().positive().max(20000).optional(),
      maxBranches: z.number().int().positive().max(1000).optional(),
    })
    .passthrough()
    .optional(),
});

export const suriixSubscriptionSchema = z.object({
  id: z.string().trim().min(1).max(120),
  subscriptionNumber: z.string().trim().max(80).optional(),
  status: z.string().trim().max(40).optional(),
  startsAt: z.string().datetime({ offset: true }).nullable().optional(),
  endsAt: z.string().datetime({ offset: true }).nullable().optional(),
  durationDays: z.number().int().positive().max(3650).optional(),
  agreedPrice: z.number().nonnegative().max(100_000_000).optional(),
  currency: z.string().trim().min(3).max(10).optional(),
  billingCycle: z.string().trim().max(40).optional(),
  daysAdded: z.number().int().positive().max(3650).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const suriixEventPayloadSchema = z
  .object({
    eventId: z.string().trim().min(8).max(160),
    eventType: z.enum(SURIIX_EVENT_TYPES),
    timestamp: z.string().datetime({ offset: true }).optional(),
    productCode: z.string().trim().min(1).max(60).optional(),
    activateImmediately: z.boolean().optional(),
    customer: suriixCustomerSchema.optional(),
    plan: suriixPlanSchema.optional(),
    subscription: suriixSubscriptionSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.eventType === "PLAN_SYNC") {
      if (!data.plan) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "PLAN_SYNC requires plan payload.",
          path: ["plan"],
        });
      }
      return;
    }
    if (!data.subscription) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "subscription payload is required for this event type.",
        path: ["subscription"],
      });
    }
  });

export type SuriixEventPayload = z.infer<typeof suriixEventPayloadSchema>;

export interface IntegrationProcessResult {
  httpStatus: number;
  body: {
    ok: boolean;
    code: string;
    eventId: string;
    eventType: string;
    alreadyProcessed?: boolean;
    clinicId?: string;
    ownerUserId?: string;
    subscriptionId?: string;
    clinicSlug?: string;
    clinicStatus?: string;
    subscriptionStatus?: string;
    linkedExistingUser?: boolean;
    linkedExistingClinic?: boolean;
    activationTokenIssued?: boolean;
    planId?: string;
    planCode?: string;
    planIsActive?: boolean;
    error?: string;
  };
}

export class IntegrationConflictError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "IntegrationConflictError";
  }
}

export function getSuriixWebhookSecret(): string {
  return (
    process.env.SURIIX_CLINIC_WEBHOOK_SECRET?.trim() ||
    process.env.SURIIX_WEBHOOK_SECRET?.trim() ||
    ""
  );
}

export function computeSuriixSignature(timestamp: string, rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`, "utf8").digest("hex");
}

export function verifySuriixSignature(
  timestamp: string,
  rawBody: string,
  providedHeader: string,
  secret: string
): boolean {
  if (!timestamp || !providedHeader || !secret) return false;
  const normalized = providedHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) return false;

  const expected = computeSuriixSignature(timestamp, rawBody, secret);
  const a = Buffer.from(normalized, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifySuriixTimestamp(
  timestampHeader: string,
  nowMs: number = Date.now(),
  maxSkewSeconds: number = DEFAULT_MAX_TIMESTAMP_SKEW_SECONDS
): { ok: true; epochMs: number } | { ok: false; reason: string } {
  const trimmed = timestampHeader.trim();
  if (!trimmed) return { ok: false, reason: "Missing X-Suriix-Timestamp header." };

  let epochMs: number;
  if (/^\d{10,13}$/.test(trimmed)) {
    const num = Number(trimmed);
    epochMs = trimmed.length === 10 ? num * 1000 : num;
  } else {
    epochMs = Date.parse(trimmed);
  }

  if (!Number.isFinite(epochMs)) {
    return { ok: false, reason: "Invalid X-Suriix-Timestamp format." };
  }

  const skewMs = Math.abs(nowMs - epochMs);
  if (skewMs > maxSkewSeconds * 1000) {
    return { ok: false, reason: "Event timestamp is outside the allowed replay window." };
  }

  return { ok: true, epochMs };
}

export function mapBillingCycle(billingCycle?: string, durationDays?: number): BillingCycle {
  const normalized = (billingCycle || "").trim().toLowerCase();
  if (normalized === "yearly" || normalized === "annual") return BillingCycle.YEARLY;
  if (durationDays && durationDays >= 300) return BillingCycle.YEARLY;
  return BillingCycle.MONTHLY;
}

function slugifyClinicName(raw: string): string {
  const ascii = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42);
  const base = ascii || "clinic";
  return `${base}-${randomBytes(3).toString("hex")}`;
}

function buildUsernameFromEmail(email: string): string {
  const local = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 36);
  const base = local.length >= 3 ? local : "owner";
  return `${base}.${randomBytes(2).toString("hex")}`;
}

function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

function toPrismaJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

/**
 * Resolves a plan from PostgreSQL by code. If missing from the DB but present
 * in the approved Suriix Clinic catalog, provisions it automatically with its
 * authoritative limits and features.
 */
async function resolveOrProvisionPlan(
  tx: Prisma.TransactionClient,
  rawCode: string,
  options?: { allowBasicFallback?: boolean }
) {
  const normalizedCode = rawCode.trim().toLowerCase();
  const existing = normalizedCode
    ? await tx.plan.findFirst({
        where: { code: { equals: normalizedCode, mode: "insensitive" } },
      })
    : null;
  if (existing) return existing;

  const catalogDef = findApprovedPlanByCode(normalizedCode);
  if (catalogDef) {
    return tx.plan.create({
      data: {
        code: catalogDef.code,
        nameAr: catalogDef.nameAr,
        nameEn: catalogDef.nameEn,
        descriptionAr: catalogDef.descriptionAr,
        descriptionEn: catalogDef.descriptionEn,
        monthlyPrice: new Prisma.Decimal(catalogDef.monthlyPrice),
        yearlyPrice: new Prisma.Decimal(catalogDef.yearlyPrice),
        currency: catalogDef.currency,
        maxDoctors: catalogDef.maxDoctors,
        maxStaff: catalogDef.maxStaff,
        maxUsers: catalogDef.maxUsers,
        maxBranches: catalogDef.maxBranches,
        isActive: true,
        sortOrder: catalogDef.sortOrder,
        features: toPrismaJson(catalogDef.features),
      },
    });
  }

  if (options?.allowBasicFallback) {
    return (
      (await tx.plan.findUnique({ where: { code: "basic" } })) ||
      (await tx.plan.findFirst({ orderBy: { sortOrder: "asc" } }))
    );
  }

  return null;
}

function parsePlanFeatures(raw: unknown): Partial<PlanFeaturesConfig> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Partial<PlanFeaturesConfig>;
}

/**
 * Processes an authenticated, schema-validated Suriix.com integration event idempotently.
 */
export async function processSuriixIntegrationEvent(
  event: SuriixEventPayload,
  db: PrismaClient,
  options?: { ipAddress?: string | null; now?: Date }
): Promise<IntegrationProcessResult> {
  const now = options?.now ?? new Date();
  const ipAddress = options?.ipAddress ?? null;

  // 1) Durable Inbox reservation (guarantees eventId is never processed twice).
  const existingInbox = await db.integrationInboxEvent.findUnique({
    where: { eventId: event.eventId },
  });

  if (existingInbox) {
    if (existingInbox.processingStatus === IntegrationEventStatus.PROCESSED) {
      const cached =
        existingInbox.result && typeof existingInbox.result === "object"
          ? (existingInbox.result as Record<string, unknown>)
          : {};
      return {
        httpStatus: 200,
        body: {
          ok: true,
          code: "ALREADY_PROCESSED",
          eventId: event.eventId,
          eventType: event.eventType,
          alreadyProcessed: true,
          clinicId: typeof cached.clinicId === "string" ? cached.clinicId : undefined,
          ownerUserId: typeof cached.ownerUserId === "string" ? cached.ownerUserId : undefined,
          subscriptionId: typeof cached.subscriptionId === "string" ? cached.subscriptionId : undefined,
          clinicSlug: typeof cached.clinicSlug === "string" ? cached.clinicSlug : undefined,
          clinicStatus: typeof cached.clinicStatus === "string" ? cached.clinicStatus : undefined,
          subscriptionStatus:
            typeof cached.subscriptionStatus === "string" ? cached.subscriptionStatus : undefined,
        },
      };
    }

    if (existingInbox.processingStatus === IntegrationEventStatus.PROCESSING) {
      return {
        httpStatus: 409,
        body: {
          ok: false,
          code: "EVENT_IN_PROGRESS",
          eventId: event.eventId,
          eventType: event.eventType,
          error: "This event is currently being processed.",
        },
      };
    }

    // Previous attempt FAILED or stayed PENDING -> allow safe retry.
    await db.integrationInboxEvent.update({
      where: { eventId: event.eventId },
      data: {
        processingStatus: IntegrationEventStatus.PROCESSING,
        errorMessage: null,
      },
    });
  } else {
    try {
      await db.integrationInboxEvent.create({
        data: {
          eventId: event.eventId,
          eventType: event.eventType,
          source: "suriix_hub",
          processingStatus: IntegrationEventStatus.PROCESSING,
          payload: toPrismaJson(event),
          receivedAt: now,
        },
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return {
          httpStatus: 200,
          body: {
            ok: true,
            code: "ALREADY_PROCESSED",
            eventId: event.eventId,
            eventType: event.eventType,
            alreadyProcessed: true,
          },
        };
      }
      throw err;
    }
  }

  try {
    const outcome = await db.$transaction(
      async (tx) => {
      if (event.eventType === "PLAN_SYNC") {
        if (!event.plan) {
          throw new IntegrationConflictError("MISSING_PLAN", "PLAN_SYNC requires plan data.");
        }
        const incoming = event.plan;
        const normalizedCode = incoming.code.trim().toLowerCase();
        const existingPlan = await tx.plan.findFirst({
          where: { code: { equals: normalizedCode, mode: "insensitive" } },
        });

        const existingFeatures =
          existingPlan?.features && typeof existingPlan.features === "object" && !Array.isArray(existingPlan.features)
            ? (existingPlan.features as Record<string, unknown>)
            : {};
        const catalogDef = findApprovedPlanByCode(normalizedCode);

        // Never auto-enable multiBranch (still under development).
        const mergedFeatures: Record<string, unknown> = {
          ...(catalogDef ? catalogDef.features : {}),
          ...existingFeatures,
          multiBranch: false,
        };

        const monthlyVal =
          incoming.monthlyPrice ??
          incoming.price ??
          (existingPlan ? Number(existingPlan.monthlyPrice) : catalogDef?.monthlyPrice ?? 0);
        const yearlyVal =
          incoming.yearlyPrice ??
          (existingPlan
            ? Number(existingPlan.yearlyPrice)
            : catalogDef?.yearlyPrice ?? Math.round(monthlyVal * 10 * 100) / 100);
        const limits = incoming.usageLimits || {};

        const maxDoctors = limits.maxDoctors ?? existingPlan?.maxDoctors ?? catalogDef?.maxDoctors ?? 2;
        const maxStaff = limits.maxStaff ?? existingPlan?.maxStaff ?? catalogDef?.maxStaff ?? 3;
        const maxUsers = limits.maxUsers ?? existingPlan?.maxUsers ?? catalogDef?.maxUsers ?? maxDoctors + maxStaff;
        const maxBranches = existingPlan?.maxBranches ?? catalogDef?.maxBranches ?? 1;

        const savedPlan = existingPlan
          ? await tx.plan.update({
              where: { id: existingPlan.id },
              data: {
                nameAr: incoming.nameAr ?? existingPlan.nameAr,
                nameEn: incoming.nameEn ?? existingPlan.nameEn,
                descriptionAr: incoming.descriptionAr ?? existingPlan.descriptionAr,
                descriptionEn: incoming.descriptionEn ?? existingPlan.descriptionEn,
                monthlyPrice: new Prisma.Decimal(monthlyVal),
                yearlyPrice: new Prisma.Decimal(yearlyVal),
                currency: (incoming.currency || existingPlan.currency || "SAR").toUpperCase().slice(0, 10),
                maxDoctors,
                maxStaff,
                maxUsers,
                maxBranches,
                isActive: incoming.isActive !== undefined ? incoming.isActive : existingPlan.isActive,
                sortOrder: incoming.sortOrder ?? existingPlan.sortOrder,
                features: toPrismaJson(mergedFeatures),
              },
            })
          : await tx.plan.create({
              data: {
                code: normalizedCode,
                nameAr: incoming.nameAr || normalizedCode,
                nameEn: incoming.nameEn || normalizedCode,
                descriptionAr: incoming.descriptionAr || null,
                descriptionEn: incoming.descriptionEn || null,
                monthlyPrice: new Prisma.Decimal(monthlyVal),
                yearlyPrice: new Prisma.Decimal(yearlyVal),
                currency: (incoming.currency || "SAR").toUpperCase().slice(0, 10),
                maxDoctors,
                maxStaff,
                maxUsers,
                maxBranches: 1,
                isActive: incoming.isActive ?? false,
                sortOrder: incoming.sortOrder ?? 0,
                features: toPrismaJson(mergedFeatures),
              },
            });

        await tx.auditLog.create({
          data: {
            clinicId: null,
            action: "INTEGRATION_PLAN_SYNCED",
            entityType: "Plan",
            entityId: savedPlan.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              code: savedPlan.code,
              monthlyPrice: Number(savedPlan.monthlyPrice),
              yearlyPrice: Number(savedPlan.yearlyPrice),
              isActive: savedPlan.isActive,
              maxDoctors: savedPlan.maxDoctors,
              maxStaff: savedPlan.maxStaff,
              maxUsers: savedPlan.maxUsers,
              multiBranch: false,
            }),
            ipAddress,
          },
        });

        return {
          planId: savedPlan.id,
          planCode: savedPlan.code,
          planIsActive: savedPlan.isActive,
        };
      }

      if (!event.subscription) {
        throw new IntegrationConflictError(
          "MISSING_SUBSCRIPTION",
          `${event.eventType} requires subscription data.`
        );
      }

      const isSyncMissingSub =
        event.eventType === "SUBSCRIPTION_SYNC" &&
        Boolean(event.customer) &&
        !(await tx.subscription.findUnique({
          where: { externalSubscriptionId: event.subscription.id },
          select: { id: true },
        }));

      if (
        event.eventType === "SUBSCRIPTION_APPROVED" ||
        event.eventType === "CLINIC_CREATE" ||
        isSyncMissingSub
      ) {
        if (!event.customer) {
          throw new IntegrationConflictError(
            "MISSING_CUSTOMER",
            "SUBSCRIPTION_APPROVED requires customer data."
          );
        }

        const customer = event.customer;
        const subData = event.subscription;
        const normalizedEmail = customer.email.toLowerCase();
        const clinicDisplayName = (customer.companyName || customer.fullName).trim();

        // Check existing subscription by externalSubscriptionId first.
        const existingSub = await tx.subscription.findUnique({
          where: { externalSubscriptionId: subData.id },
          include: { clinic: true },
        });

        // Check existing clinic by externalCustomerId, then email.
        let clinic = await tx.clinic.findUnique({
          where: { externalCustomerId: customer.id },
        });
        let linkedExistingClinic = Boolean(clinic);

        if (
          existingSub &&
          existingSub.clinic.externalCustomerId &&
          existingSub.clinic.externalCustomerId !== customer.id
        ) {
          throw new IntegrationConflictError(
            "SUBSCRIPTION_CUSTOMER_CONFLICT",
            `Subscription ${subData.id} is already linked to a different externalCustomerId.`
          );
        }

        if (existingSub && !clinic) {
          clinic = existingSub.clinic;
          linkedExistingClinic = true;
          if (!clinic.externalCustomerId) {
            clinic = await tx.clinic.update({
              where: { id: clinic.id },
              data: { externalCustomerId: customer.id },
            });
          }
        }

        if (!clinic) {
          const clinicByEmail = await tx.clinic.findFirst({
            where: { email: { equals: normalizedEmail, mode: "insensitive" } },
          });
          if (clinicByEmail) {
            if (
              clinicByEmail.externalCustomerId &&
              clinicByEmail.externalCustomerId !== customer.id
            ) {
              throw new IntegrationConflictError(
                "CUSTOMER_EMAIL_CONFLICT",
                `Clinic email ${normalizedEmail} is already linked to another externalCustomerId.`
              );
            }
            clinic = await tx.clinic.update({
              where: { id: clinicByEmail.id },
              data: { externalCustomerId: customer.id },
            });
            linkedExistingClinic = true;
          }
        }

        // Check existing user by email.
        let owner = await tx.user.findUnique({
          where: { email: normalizedEmail },
          include: { clinic: true },
        });
        let linkedExistingUser = Boolean(owner);
        let activationTokenIssued = false;

        if (owner) {
          if (owner.role === UserRole.SUPER_ADMIN) {
            throw new IntegrationConflictError(
              "SUPER_ADMIN_EMAIL_CONFLICT",
              "Cannot bind a clinic subscription to a platform SUPER_ADMIN account."
            );
          }
          if (clinic && owner.clinicId && owner.clinicId !== clinic.id) {
            throw new IntegrationConflictError(
              "USER_CLINIC_CONFLICT",
              `User ${normalizedEmail} already belongs to a different clinic.`
            );
          }
          if (!clinic && owner.clinic) {
            if (
              owner.clinic.externalCustomerId &&
              owner.clinic.externalCustomerId !== customer.id
            ) {
              throw new IntegrationConflictError(
                "CUSTOMER_EMAIL_CONFLICT",
                `User's clinic is already linked to a different externalCustomerId.`
              );
            }
            clinic = await tx.clinic.update({
              where: { id: owner.clinic.id },
              data: { externalCustomerId: customer.id },
            });
            linkedExistingClinic = true;
          }
        }

        const incomingSyncStatus = (subData.status || "").trim().toUpperCase();
        const shouldActivate =
          event.eventType === "SUBSCRIPTION_SYNC"
            ? incomingSyncStatus === "ACTIVE"
            : event.activateImmediately !== false;
        const targetClinicStatus =
          event.eventType === "SUBSCRIPTION_SYNC" &&
          (incomingSyncStatus === "SUSPENDED" ||
            incomingSyncStatus === "EXPIRED" ||
            incomingSyncStatus === "CANCELLED")
            ? ClinicStatus.SUSPENDED
            : shouldActivate
              ? ClinicStatus.ACTIVE
              : ClinicStatus.PENDING;
        const targetSubStatus =
          event.eventType === "SUBSCRIPTION_SYNC" && incomingSyncStatus === "SUSPENDED"
            ? SubscriptionStatus.SUSPENDED
            : event.eventType === "SUBSCRIPTION_SYNC" && incomingSyncStatus === "EXPIRED"
              ? SubscriptionStatus.EXPIRED
              : event.eventType === "SUBSCRIPTION_SYNC" && incomingSyncStatus === "CANCELLED"
                ? SubscriptionStatus.CANCELLED
                : shouldActivate
                  ? SubscriptionStatus.ACTIVE
                  : SubscriptionStatus.TRIAL;

        // Resolve or auto-provision plan from the approved catalog before creating clinic & owner
        // so clinic specialty and owner permissions match the subscribed plan entitlements.
        const rawPlanCode = (event.plan?.code || "basic").trim().toLowerCase();
        const plan = await resolveOrProvisionPlan(tx, rawPlanCode, {
          allowBasicFallback: true,
        });

        if (!plan) {
          throw new IntegrationConflictError(
            "PLAN_NOT_FOUND",
            `No matching plan found in Suriix Clinic for code '${rawPlanCode}'.`
          );
        }

        const planFeatures = parsePlanFeatures(plan.features);
        const specialtyLabels = getSpecialtyLabelForTrack(planFeatures.specialtyTrack);
        const ownerPermissions = buildOwnerPermissionsForFeatures(planFeatures);

        if (!clinic) {
          clinic = await tx.clinic.create({
            data: {
              slug: slugifyClinicName(clinicDisplayName),
              externalCustomerId: customer.id,
              nameAr: clinicDisplayName,
              nameEn: clinicDisplayName,
              specialtyAr: specialtyLabels.ar,
              specialtyEn: specialtyLabels.en,
              phone: customer.phone ?? null,
              email: normalizedEmail,
              status: targetClinicStatus,
              multiBranchEnabled: false,
            },
          });
        } else if (shouldActivate && clinic.status !== ClinicStatus.ACTIVE) {
          clinic = await tx.clinic.update({
            where: { id: clinic.id },
            data: { status: ClinicStatus.ACTIVE },
          });
        }

        if (!owner) {
          const randomPassword = randomBytes(24).toString("base64url");
          owner = await tx.user.create({
            data: {
              clinicId: clinic.id,
              username: buildUsernameFromEmail(normalizedEmail),
              email: normalizedEmail,
              fullName: customer.fullName,
              passwordHash: hashPassword(randomPassword),
              role: UserRole.CLINIC_OWNER,
              permissions: ownerPermissions,
              isActive: true,
            },
            include: { clinic: true },
          });

          // Create one-time password setup token (never store or email plaintext passwords).
          const rawSetupToken = randomBytes(32).toString("base64url");
          await tx.passwordResetToken.create({
            data: {
              userId: owner.id,
              tokenHash: sha256Hex(rawSetupToken),
              expiresAt: new Date(now.getTime() + 48 * 3_600_000),
            },
          });
          activationTokenIssued = true;
          linkedExistingUser = false;
        }

        const durationDays =
          subData.durationDays || event.plan?.durationDays || 30;
        const startsAt = subData.startsAt ? new Date(subData.startsAt) : now;
        const endsAt = subData.endsAt
          ? new Date(subData.endsAt)
          : new Date(startsAt.getTime() + durationDays * 86_400_000);
        const billingCycle = mapBillingCycle(
          subData.billingCycle || event.plan?.billingCycle,
          durationDays
        );
        const priceSnapshot = new Prisma.Decimal(
          subData.agreedPrice ?? event.plan?.price ?? Number(plan.monthlyPrice)
        );
        const currency = (subData.currency || event.plan?.currency || plan.currency || "SAR")
          .toUpperCase()
          .slice(0, 10);

        const subscription = existingSub
          ? await tx.subscription.update({
              where: { id: existingSub.id },
              data: {
                planId: plan.id,
                billingCycle,
                status: targetSubStatus,
                paymentStatus: shouldActivate ? PaymentStatus.PAID : PaymentStatus.MANUAL_PENDING,
                priceSnapshot,
                currency,
                startsAt,
                endsAt,
                notes: subData.notes ?? existingSub.notes,
              },
            })
          : await tx.subscription.create({
              data: {
                clinicId: clinic.id,
                planId: plan.id,
                externalSubscriptionId: subData.id,
                billingCycle,
                status: targetSubStatus,
                paymentStatus: shouldActivate ? PaymentStatus.PAID : PaymentStatus.MANUAL_PENDING,
                priceSnapshot,
                currency,
                startsAt,
                endsAt,
                notes: subData.notes ?? `Provisioned from Suriix.com (${subData.subscriptionNumber || subData.id})`,
              },
            });

        await tx.auditLog.create({
          data: {
            clinicId: clinic.id,
            action:
              event.eventType === "SUBSCRIPTION_SYNC"
                ? "INTEGRATION_SUBSCRIPTION_SYNC_PROVISIONED"
                : "INTEGRATION_SUBSCRIPTION_APPROVED",
            entityType: "Subscription",
            entityId: subscription.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalCustomerId: customer.id,
              externalSubscriptionId: subData.id,
              planCode: plan.code,
              linkedExistingClinic,
              linkedExistingUser,
              activationTokenIssued,
            }),
            ipAddress,
          },
        });

        return {
          clinicId: clinic.id,
          ownerUserId: owner.id,
          subscriptionId: subscription.id,
          clinicSlug: clinic.slug,
          clinicStatus: clinic.status,
          subscriptionStatus: subscription.status,
          linkedExistingClinic,
          linkedExistingUser,
          activationTokenIssued,
        };
      }

      // Renewal / Suspension / Cancellation operate on existing linked Subscription.
      const existingSub = await tx.subscription.findUnique({
        where: { externalSubscriptionId: event.subscription.id },
        include: { clinic: true },
      });

      if (!existingSub) {
        throw new IntegrationConflictError(
          "SUBSCRIPTION_NOT_FOUND",
          `No Suriix Clinic subscription is linked to externalSubscriptionId '${event.subscription.id}'.`
        );
      }

      if (
        event.customer?.id &&
        existingSub.clinic.externalCustomerId &&
        existingSub.clinic.externalCustomerId !== event.customer.id
      ) {
        throw new IntegrationConflictError(
          "SUBSCRIPTION_CUSTOMER_CONFLICT",
          `Subscription ${event.subscription.id} does not belong to externalCustomerId '${event.customer.id}'.`
        );
      }

      if (event.eventType === "SUBSCRIPTION_RENEWED") {
        const daysToAdd = event.subscription.daysAdded || event.subscription.durationDays || 30;
        const baseTime =
          existingSub.endsAt.getTime() > now.getTime()
            ? existingSub.endsAt.getTime()
            : now.getTime();
        const nextEndsAt = event.subscription.endsAt
          ? new Date(event.subscription.endsAt)
          : new Date(baseTime + daysToAdd * 86_400_000);

        const updatedSub = await tx.subscription.update({
          where: { id: existingSub.id },
          data: {
            endsAt: nextEndsAt,
            status: SubscriptionStatus.ACTIVE,
            paymentStatus: PaymentStatus.PAID,
          },
        });

        const updatedClinic = await tx.clinic.update({
          where: { id: existingSub.clinicId },
          data: { status: ClinicStatus.ACTIVE },
        });

        await tx.auditLog.create({
          data: {
            clinicId: existingSub.clinicId,
            action: "INTEGRATION_SUBSCRIPTION_RENEWED",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalSubscriptionId: event.subscription.id,
              previousEndsAt: existingSub.endsAt.toISOString(),
              newEndsAt: nextEndsAt.toISOString(),
            }),
            ipAddress,
          },
        });

        return {
          clinicId: updatedClinic.id,
          subscriptionId: updatedSub.id,
          clinicSlug: updatedClinic.slug,
          clinicStatus: updatedClinic.status,
          subscriptionStatus: updatedSub.status,
        };
      }

      if (event.eventType === "PLAN_CHANGED") {
        const rawPlanCode = (event.plan?.code || "").trim().toLowerCase();
        if (!rawPlanCode) {
          throw new IntegrationConflictError(
            "MISSING_PLAN",
            "PLAN_CHANGED requires plan.code."
          );
        }
        const nextPlan = await resolveOrProvisionPlan(tx, rawPlanCode, {
          allowBasicFallback: false,
        });
        if (!nextPlan) {
          throw new IntegrationConflictError(
            "PLAN_NOT_FOUND",
            `No matching plan found in Suriix Clinic for code '${rawPlanCode}'.`
          );
        }

        // Keep clinic owner permissions synced with the new plan entitlements.
        const nextOwnerPerms = buildOwnerPermissionsForFeatures(
          parsePlanFeatures(nextPlan.features)
        );
        await tx.user.updateMany({
          where: { clinicId: existingSub.clinicId, role: UserRole.CLINIC_OWNER },
          data: { permissions: nextOwnerPerms },
        });

        const billingCycle = mapBillingCycle(
          event.subscription.billingCycle || event.plan?.billingCycle,
          event.subscription.durationDays || event.plan?.durationDays
        );
        const priceSnapshot = new Prisma.Decimal(
          event.subscription.agreedPrice ??
            event.plan?.price ??
            Number(billingCycle === BillingCycle.YEARLY ? nextPlan.yearlyPrice : nextPlan.monthlyPrice)
        );
        const currency = (
          event.subscription.currency ||
          event.plan?.currency ||
          nextPlan.currency ||
          "SAR"
        )
          .toUpperCase()
          .slice(0, 10);

        const updatedSub = await tx.subscription.update({
          where: { id: existingSub.id },
          data: {
            planId: nextPlan.id,
            billingCycle,
            priceSnapshot,
            currency,
            ...(event.subscription.endsAt
              ? { endsAt: new Date(event.subscription.endsAt) }
              : {}),
            notes: event.subscription.notes ?? existingSub.notes,
          },
        });

        await tx.auditLog.create({
          data: {
            clinicId: existingSub.clinicId,
            action: "INTEGRATION_PLAN_CHANGED",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalSubscriptionId: event.subscription.id,
              previousPlanId: existingSub.planId,
              newPlanCode: nextPlan.code,
            }),
            ipAddress,
          },
        });

        return {
          clinicId: existingSub.clinicId,
          subscriptionId: updatedSub.id,
          clinicSlug: existingSub.clinic.slug,
          clinicStatus: existingSub.clinic.status,
          subscriptionStatus: updatedSub.status,
        };
      }

      if (event.eventType === "SUBSCRIPTION_SYNC") {
        const statusRaw = (event.subscription.status || "").trim().toUpperCase();
        const validSubStatuses = new Set<string>([
          "TRIAL",
          "ACTIVE",
          "SUSPENDED",
          "EXPIRED",
          "CANCELLED",
        ]);
        const nextSubStatus = validSubStatuses.has(statusRaw)
          ? (statusRaw as SubscriptionStatus)
          : existingSub.status;

        let nextPlanId = existingSub.planId;
        if (event.plan?.code) {
          const foundPlan = await resolveOrProvisionPlan(tx, event.plan.code, {
            allowBasicFallback: false,
          });
          if (foundPlan) nextPlanId = foundPlan.id;
        }

        const updatedSub = await tx.subscription.update({
          where: { id: existingSub.id },
          data: {
            planId: nextPlanId,
            status: nextSubStatus,
            ...(event.subscription.startsAt
              ? { startsAt: new Date(event.subscription.startsAt) }
              : {}),
            ...(event.subscription.endsAt
              ? { endsAt: new Date(event.subscription.endsAt) }
              : {}),
            ...(event.subscription.agreedPrice !== undefined
              ? { priceSnapshot: new Prisma.Decimal(event.subscription.agreedPrice) }
              : {}),
            ...(event.subscription.currency
              ? { currency: event.subscription.currency.toUpperCase().slice(0, 10) }
              : {}),
            ...(event.subscription.notes !== undefined
              ? { notes: event.subscription.notes }
              : {}),
          },
        });

        const nextClinicStatus =
          nextSubStatus === SubscriptionStatus.ACTIVE ||
          nextSubStatus === SubscriptionStatus.TRIAL
            ? ClinicStatus.ACTIVE
            : ClinicStatus.SUSPENDED;

        const updatedClinic = await tx.clinic.update({
          where: { id: existingSub.clinicId },
          data: { status: nextClinicStatus },
        });

        if (nextClinicStatus === ClinicStatus.SUSPENDED) {
          await tx.session.updateMany({
            where: { revokedAt: null, user: { clinicId: existingSub.clinicId } },
            data: { revokedAt: now },
          });
        }

        await tx.auditLog.create({
          data: {
            clinicId: existingSub.clinicId,
            action: "INTEGRATION_SUBSCRIPTION_SYNCED",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalSubscriptionId: event.subscription.id,
              subscriptionStatus: nextSubStatus,
              clinicStatus: nextClinicStatus,
            }),
            ipAddress,
          },
        });

        return {
          clinicId: updatedClinic.id,
          subscriptionId: updatedSub.id,
          clinicSlug: updatedClinic.slug,
          clinicStatus: updatedClinic.status,
          subscriptionStatus: updatedSub.status,
        };
      }

      if (event.eventType === "SUBSCRIPTION_EXPIRED") {
        const updatedSub = await tx.subscription.update({
          where: { id: existingSub.id },
          data: { status: SubscriptionStatus.EXPIRED },
        });
        const updatedClinic = await tx.clinic.update({
          where: { id: existingSub.clinicId },
          data: { status: ClinicStatus.SUSPENDED },
        });
        await tx.session.updateMany({
          where: { revokedAt: null, user: { clinicId: existingSub.clinicId } },
          data: { revokedAt: now },
        });

        await tx.auditLog.create({
          data: {
            clinicId: existingSub.clinicId,
            action: "INTEGRATION_SUBSCRIPTION_EXPIRED",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalSubscriptionId: event.subscription.id,
            }),
            ipAddress,
          },
        });

        return {
          clinicId: updatedClinic.id,
          subscriptionId: updatedSub.id,
          clinicSlug: updatedClinic.slug,
          clinicStatus: updatedClinic.status,
          subscriptionStatus: updatedSub.status,
        };
      }

      if (event.eventType === "SUBSCRIPTION_SUSPENDED") {
        const updatedSub = await tx.subscription.update({
          where: { id: existingSub.id },
          data: { status: SubscriptionStatus.SUSPENDED },
        });
        const updatedClinic = await tx.clinic.update({
          where: { id: existingSub.clinicId },
          data: { status: ClinicStatus.SUSPENDED },
        });
        await tx.session.updateMany({
          where: { revokedAt: null, user: { clinicId: existingSub.clinicId } },
          data: { revokedAt: now },
        });

        await tx.auditLog.create({
          data: {
            clinicId: existingSub.clinicId,
            action: "INTEGRATION_SUBSCRIPTION_SUSPENDED",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: toPrismaJson({
              eventId: event.eventId,
              externalSubscriptionId: event.subscription.id,
            }),
            ipAddress,
          },
        });

        return {
          clinicId: updatedClinic.id,
          subscriptionId: updatedSub.id,
          clinicSlug: updatedClinic.slug,
          clinicStatus: updatedClinic.status,
          subscriptionStatus: updatedSub.status,
        };
      }

      // SUBSCRIPTION_CANCELLED
      const updatedSub = await tx.subscription.update({
        where: { id: existingSub.id },
        data: { status: SubscriptionStatus.CANCELLED },
      });
      const updatedClinic = await tx.clinic.update({
        where: { id: existingSub.clinicId },
        data: { status: ClinicStatus.SUSPENDED },
      });
      await tx.session.updateMany({
        where: { revokedAt: null, user: { clinicId: existingSub.clinicId } },
        data: { revokedAt: now },
      });

      await tx.auditLog.create({
        data: {
          clinicId: existingSub.clinicId,
          action: "INTEGRATION_SUBSCRIPTION_CANCELLED",
          entityType: "Subscription",
          entityId: updatedSub.id,
          metadata: toPrismaJson({
            eventId: event.eventId,
            externalSubscriptionId: event.subscription.id,
          }),
          ipAddress,
        },
      });

      return {
        clinicId: updatedClinic.id,
        subscriptionId: updatedSub.id,
        clinicSlug: updatedClinic.slug,
        clinicStatus: updatedClinic.status,
        subscriptionStatus: updatedSub.status,
      };
      },
      { maxWait: 10_000, timeout: 20_000 }
    );

    await db.integrationInboxEvent.update({
      where: { eventId: event.eventId },
      data: {
        processingStatus: IntegrationEventStatus.PROCESSED,
        result: toPrismaJson(outcome),
        processedAt: new Date(),
        errorMessage: null,
      },
    });

    return {
      httpStatus: 200,
      body: {
        ok: true,
        code: "PROCESSED",
        eventId: event.eventId,
        eventType: event.eventType,
        alreadyProcessed: false,
        ...outcome,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown processing error";
    const isConflict = err instanceof IntegrationConflictError;

    await db.integrationInboxEvent.update({
      where: { eventId: event.eventId },
      data: {
        processingStatus: IntegrationEventStatus.FAILED,
        errorMessage: message.slice(0, 1000),
      },
    });

    return {
      httpStatus: isConflict ? 409 : 500,
      body: {
        ok: false,
        code: isConflict ? err.code : "PROCESSING_ERROR",
        eventId: event.eventId,
        eventType: event.eventType,
        error: message,
      },
    };
  }
}
