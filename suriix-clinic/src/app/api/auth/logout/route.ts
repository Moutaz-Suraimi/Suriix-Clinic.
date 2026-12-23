import { NextResponse } from "next/server";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

export async function POST(request: Request) {
  const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userId = await revokeCurrentSession();
  await clearSessionCookie();

  if (userId) {
    await recordAuditLog({
      actorUserId: userId,
      action: "AUTH_LOGOUT",
      entityType: "User",
      entityId: userId,
      ipAddress,
    });
  }

  return NextResponse.json({ ok: true });
}
