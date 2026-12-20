import { hostAction } from "@/lib/game-store";
import { jsonError, readJson } from "@/lib/http";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ pin: string }> },
) {
  try {
    const { pin } = await ctx.params;
    const body = await readJson(request);
    return Response.json(
      hostAction(
        pin,
        String(body.hostToken ?? ""),
        String(body.action ?? ""),
        typeof body.autoAdvance === "boolean" ? body.autoAdvance : undefined,
        body.playerId ? String(body.playerId) : undefined,
        body.theme,
      ),
    );
  } catch (error) {
    return jsonError(error);
  }
}
