import { connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { hashQueueToken } from "@/lib/queue/ticket";

/**
 * Server-Sent Events (SSE) live status stream for a single public queue token.
 * Emits ONLY ticketCode, status, aheadCount, and proceedInstruction.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  await connection();

  if (!isDatabaseConfigured()) {
    return new Response(
      JSON.stringify({ error: "DATABASE_NOT_CONFIGURED" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const { token } = await context.params;
  if (!token || token.length < 16) {
    return new Response(JSON.stringify({ error: "INVALID_TOKEN" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const tokenHash = hashQueueToken(token);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let lastSignature = "";

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      const checkAndPush = async (): Promise<boolean> => {
        const entry = await prisma.queueEntry.findUnique({
          where: { trackingTokenHash: tokenHash },
          select: {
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

        if (
          !entry ||
          entry.trackingRevokedAt ||
          entry.trackingExpiresAt.getTime() <= Date.now()
        ) {
          sendEvent("expired", { error: "LINK_EXPIRED_OR_REVOKED" });
          return false;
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

        const payload = {
          ticketCode: entry.ticketCode,
          status: entry.status,
          aheadCount,
          calledAt: entry.calledAt,
          proceedInstruction: entry.status === "CALLED",
        };
        const sig = JSON.stringify(payload);
        if (sig !== lastSignature) {
          lastSignature = sig;
          sendEvent("status", payload);
        }

        return entry.status !== "COMPLETED" && entry.status !== "CANCELLED";
      };

      const active = await checkAndPush();
      if (!active) {
        closed = true;
        controller.close();
        return;
      }

      const interval = setInterval(async () => {
        if (closed) {
          clearInterval(interval);
          return;
        }
        try {
          const keepGoing = await checkAndPush();
          if (!keepGoing) {
            closed = true;
            clearInterval(interval);
            controller.close();
          }
        } catch {
          closed = true;
          clearInterval(interval);
          controller.close();
        }
      }, 4000);

      request.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
