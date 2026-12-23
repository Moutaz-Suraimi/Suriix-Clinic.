import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { requireApiSuperAdmin } from "@/lib/auth/rbac";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiSuperAdmin();
  if (auth.error) return auth.error;

  const requests = await prisma.subscriptionRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ requests });
}
