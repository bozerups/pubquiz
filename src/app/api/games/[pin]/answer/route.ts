import { submitAnswer } from "@/lib/game-store";
import { jsonError, readJson } from "@/lib/http";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ pin: string }> },
) {
  try {
    const { pin } = await ctx.params;
    const body = await readJson(request);
    return Response.json(
      submitAnswer(pin, String(body.playerId ?? ""), String(body.answerId ?? "")),
    );
  } catch (error) {
    return jsonError(error);
  }
}
