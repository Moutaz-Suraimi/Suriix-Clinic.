import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";

const DEFAULT_PLANS = [
  {
    code: "basic",
    nameAr: "Basic — الأساسية",
    nameEn: "Basic",
    descriptionAr: "مناسبة للعيادات الصغيرة ذات الفرع الواحد.",
    descriptionEn: "Built for small single-branch clinics.",
    monthlyPrice: "199",
    yearlyPrice: "1990",
    currency: "SAR",
    maxDoctors: 2,
    maxStaff: 3,
    maxUsers: 5,
    maxBranches: 1,
  },
  {
    code: "professional",
    nameAr: "Professional — الاحترافية",
    nameEn: "Professional",
    descriptionAr: "للعيادات المتوسطة مع حدود استخدام أعلى وتقارير متقدمة.",
    descriptionEn: "For growing clinics with higher limits and reports.",
    monthlyPrice: "449",
    yearlyPrice: "4490",
    currency: "SAR",
    maxDoctors: 8,
    maxStaff: 12,
    maxUsers: 20,
    maxBranches: 1,
  },
  {
    code: "enterprise",
    nameAr: "Enterprise — المؤسسات",
    nameEn: "Enterprise",
    descriptionAr: "للمراكز الطبية الكبيرة مع قابلية تفعيل الفروع المتعددة مستقبلاً.",
    descriptionEn: "For larger medical centers with optional multi-branch capability.",
    monthlyPrice: "999",
    yearlyPrice: "9990",
    currency: "SAR",
    maxDoctors: 50,
    maxStaff: 100,
    maxUsers: 150,
    maxBranches: 10,
  },
];

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      source: "defaults",
      plans: DEFAULT_PLANS,
    });
  }

  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({
    source: "database",
    plans,
  });
}
