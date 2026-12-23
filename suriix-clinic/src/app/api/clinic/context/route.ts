import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/prisma";
import { requireApiClinicUser } from "@/lib/auth/rbac";
import { getActiveClinicContext } from "@/lib/clinic/context";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const auth = await requireApiClinicUser();
  if (auth.error) return auth.error;

  const context = await getActiveClinicContext(auth.clinicId);
  if (!context) {
    return NextResponse.json({ error: "CLINIC_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: auth.session.user.id,
      fullName: auth.session.user.fullName,
      role: auth.session.user.role,
      permissions: auth.session.user.permissions,
    },
    ...context,
  });
}
