import { connection } from "next/server";
import { getGameState } from "@/lib/game-store";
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
    return Response.json(getGameState(pin, { role, playerId, hostToken }));
  } catch (error) {
    return jsonError(error, 404);
  }
}
