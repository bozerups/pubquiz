import { createGame } from "@/lib/game-store";
import { jsonError, readJson } from "@/lib/http";
import { parseQuiz } from "@/lib/quiz";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const quiz = parseQuiz(body.quiz ?? body);
    const game = createGame(quiz);
    return Response.json(game);
  } catch (error) {
    return jsonError(error);
  }
}
