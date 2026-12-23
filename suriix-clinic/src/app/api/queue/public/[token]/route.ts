import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashQueueToken } from "@/lib/queue/ticket";

/**
 * Public, privacy-preserving queue status lookup by opaque random token.
 * NEVER exposes patient names, doctor personal info, other patients, or medical details.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  await connection();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "INVALID_TOKEN" }, { status: 400 });
  }

  const tokenHash = hashQueueToken(token);
  const entry = await prisma.queueEntry.findUnique({
    where: { trackingTokenHash: tokenHash },
    select: {
      id: true,
      clinicId: true,
      doctorId: true,
      queueDate: true,
      ticketCode: true,
      priorityOrder: true,
      ticketNumber: true,
      status: true,
      trackingExpiresAt: true,
      trackingRevokedAt: true,
      calledAt: true,
    },
  });

  if (!entry) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (entry.trackingRevokedAt || entry.trackingExpiresAt.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "LINK_EXPIRED_OR_REVOKED", ticketCode: entry.ticketCode },
      { status: 410 }
    );
  }

  let aheadCount = 0;
  if (entry.status === "WAITING" || entry.status === "ALMOST_READY") {
    aheadCount = await prisma.queueEntry.count({
      where: {
        clinicId: entry.clinicId,
        doctorId: entry.doctorId,
        queueDate: entry.queueDate,
        status: { in: ["WAITING", "ALMOST_READY"] },
        OR: [
          { priorityOrder: { lt: entry.priorityOrder } },
          {
            priorityOrder: entry.priorityOrder,
            ticketNumber: { lt: entry.ticketNumber },
          },
        ],
      },
    });
  }

  return NextResponse.json({
    ticketCode: entry.ticketCode,
    status: entry.status,
    aheadCount,
    calledAt: entry.calledAt,
    proceedInstruction: entry.status === "CALLED",
  });
}
