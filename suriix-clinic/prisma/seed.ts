import { PrismaClient, UserRole } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

async function seedPlans() {
  const plans = [
    {
      code: "basic",
      nameAr: "Basic — الأساسية",
      nameEn: "Basic",
      descriptionAr: "مناسبة للعيادات الصغيرة ذات الفرع الواحد.",
      descriptionEn: "Built for small single-branch clinics.",
      monthlyPrice: 199,
      yearlyPrice: 1990,
      maxDoctors: 2,
      maxStaff: 3,
      maxUsers: 5,
      maxBranches: 1,
      sortOrder: 1,
      features: {
        patients: true,
        appointments: true,
        prescriptions: true,
        queue: true,
        billing: true,
        multiBranch: false,
      },
    },
    {
      code: "professional",
      nameAr: "Professional — الاحترافية",
      nameEn: "Professional",
      descriptionAr: "للعيادات المتوسطة مع حدود استخدام أعلى وتقارير متقدمة.",
      descriptionEn: "For growing clinics with higher limits and reports.",
      monthlyPrice: 449,
      yearlyPrice: 4490,
      maxDoctors: 8,
      maxStaff: 12,
      maxUsers: 20,
      maxBranches: 1,
      sortOrder: 2,
      features: {
        patients: true,
        appointments: true,
        prescriptions: true,
        queue: true,
        billing: true,
        reports: true,
        auditTrail: true,
        multiBranch: false,
      },
    },
    {
      code: "enterprise",
      nameAr: "Enterprise — المؤسسات",
      nameEn: "Enterprise",
      descriptionAr: "للمراكز الطبية الكبيرة مع قابلية تفعيل الفروع المتعددة مستقبلاً.",
      descriptionEn: "For larger medical centers with optional multi-branch capability.",
      monthlyPrice: 999,
      yearlyPrice: 9990,
      maxDoctors: 50,
      maxStaff: 100,
      maxUsers: 150,
      maxBranches: 10,
      sortOrder: 3,
      features: {
        patients: true,
        appointments: true,
        prescriptions: true,
        queue: true,
        billing: true,
        reports: true,
        auditTrail: true,
        multiBranch: true,
      },
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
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

  console.log(`Seed complete: default plans and SUPER_ADMIN '${adminUsername}' ensured.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
