import { joinGame } from "@/lib/game-store";
import { jsonError, readJson } from "@/lib/http";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ pin: string }> },
) {
  try {
    const { pin } = await ctx.params;
    const body = await readJson(request);
    const result = joinGame(
      pin,
      String(body.name ?? ""),
      body.playerId ? String(body.playerId) : undefined,
      body.avatar ? String(body.avatar) : undefined,
    );
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
