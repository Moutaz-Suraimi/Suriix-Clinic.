import { PrismaClient, UserRole } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { APPROVED_CLINIC_PLANS } from "../src/lib/plans/catalog";

const prisma = new PrismaClient();

async function seedPlans() {
  for (const plan of APPROVED_CLINIC_PLANS) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: {
        code: plan.code,
        nameAr: plan.nameAr,
        nameEn: plan.nameEn,
        descriptionAr: plan.descriptionAr,
        descriptionEn: plan.descriptionEn,
        monthlyPrice: plan.monthlyPrice,
        yearlyPrice: plan.yearlyPrice,
        currency: plan.currency,
        maxDoctors: plan.maxDoctors,
        maxStaff: plan.maxStaff,
        maxUsers: plan.maxUsers,
        maxBranches: plan.maxBranches,
        sortOrder: plan.sortOrder,
        features: { ...plan.features },
      },
    });
  }
}

async function main() {
  const adminUsername = process.env.SEED_SUPER_ADMIN_USERNAME?.trim() || "suriix-admin";
  const adminEmail = process.env.SEED_SUPER_ADMIN_EMAIL?.trim() || "admin@suriix.example";
  const adminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD?.trim();

  if (!adminPassword || adminPassword === "CHANGE_ME_STRONG_PASSWORD") {
    throw new Error(
      "Set a strong SEED_SUPER_ADMIN_PASSWORD in .env before running prisma db seed."
    );
  }

  await seedPlans();

  await prisma.user.upsert({
    where: { username: adminUsername },
    update: {},
    create: {
      username: adminUsername,
      email: adminEmail,
      fullName: "Suriix Super Admin",
      passwordHash: hashPassword(adminPassword),
      role: UserRole.SUPER_ADMIN,
      clinicId: null,
      permissions: [],
      isActive: true,
    },
  });

  console.log(
    `Seed complete: ${APPROVED_CLINIC_PLANS.length} approved plans and SUPER_ADMIN '${adminUsername}' ensured.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
