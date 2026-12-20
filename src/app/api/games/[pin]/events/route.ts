import { connection } from "next/server";
import { subscribe } from "@/lib/game-store";
import { jsonError } from "@/lib/http";

export async function GET(
  request: Request,
  ctx: { params: Promise<{ pin: string }> },
) {
  await connection();
  try {
    const { pin } = await ctx.params;
    const url = new URL(request.url);
    const role = url.searchParams.get("role") === "host" ? "host" : "player";
    const playerId = url.searchParams.get("playerId") ?? undefined;
    const hostToken = url.searchParams.get("hostToken") ?? undefined;
    const encoder = new TextEncoder();
    const key = `${role}:${playerId ?? hostToken ?? "anon"}:${crypto.randomUUID()}`;

    const stream = new ReadableStream({
      start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        const unsubscribe = subscribe(pin, key, send, { role, playerId, hostToken });
        const heartbeat = setInterval(() => {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        }, 15000);

        const close = () => {
          clearInterval(heartbeat);
          unsubscribe();
          try {
            controller.close();
          } catch {
            // already closed
          }
        };

        request.signal.addEventListener("abort", close);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return jsonError(error, 404);
  }
}
