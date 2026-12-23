import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured } from "@/lib/db/prisma";
import { getCurrentSession } from "@/lib/auth/session";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { authenticated: false, databaseConfigured: false, user: null },
      { status: 200 }
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false, databaseConfigured: true, user: null },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    databaseConfigured: true,
    user: session.user,
  });
}
