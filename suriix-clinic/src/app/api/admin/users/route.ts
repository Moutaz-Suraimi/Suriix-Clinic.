import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";

export async function GET(request: Request) {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role")?.trim();

  const users = await prisma.user.findMany({
    where: {
      role:
        role && ["CLINIC_OWNER", "DOCTOR", "RECEPTIONIST", "STAFF"].includes(role)
          ? (role as "CLINIC_OWNER" | "DOCTOR" | "RECEPTIONIST" | "STAFF")
          : { not: "SUPER_ADMIN" },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      clinic: { select: { id: true, nameAr: true, nameEn: true, slug: true } },
    },
  });

  return NextResponse.json({ users });
}
