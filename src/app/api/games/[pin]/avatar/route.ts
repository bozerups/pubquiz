import { setAvatar } from "@/lib/game-store";
import { jsonError, readJson } from "@/lib/http";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ pin: string }> },
) {
  try {
    const { pin } = await ctx.params;
    const body = await readJson(request);
    return Response.json(setAvatar(pin, String(body.playerId ?? ""), String(body.avatar ?? "")));
  } catch (error) {
    return jsonError(error);
  }
}
