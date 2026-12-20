import type { PublicAward } from "./types";

export type AwardCandidate = {
  id: string;
  name: string;
  avatar: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  fastestCorrectMs: number | null;
  longestStreak: number;
  thumbsUpCount: number;
  thumbsDownCount: number;
};

function formatNames(names: string[]) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} en ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;
}

function gaatNaar(pluralSubject: boolean) {
  return pluralSubject ? "gaan naar" : "gaat naar";
}

function formatSeconds(ms: number) {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} seconden`;
}

function winnersBy(
  players: AwardCandidate[],
  score: (player: AwardCandidate) => number,
  mode: "max" | "min",
) {
  if (players.length === 0) return [];
  const values = players.map(score);
  const target = mode === "max" ? Math.max(...values) : Math.min(...values);
  return players.filter((player) => score(player) === target);
}

function award(
  id: string,
  title: string,
  phrase: string,
  pluralSubject: boolean,
  detail: string,
  winners: AwardCandidate[],
): PublicAward {
  const names = winners.map((player) => player.name);
  return {
    id,
    title,
    line: `${phrase} ${gaatNaar(pluralSubject)} ${formatNames(names)}`,
    detail,
    winners: winners.map((player) => ({
      id: player.id,
      name: player.name,
      avatar: player.avatar,
    })),
  };
}

function distinctive(winners: AwardCandidate[], total: number) {
  return winners.length > 0 && winners.length < total;
}

export function buildAwards(players: AwardCandidate[], questionCount: number): PublicAward[] {
  if (players.length === 0) return [];

  const awards: PublicAward[] = [];
  const scores = players.map((player) => player.score);
  const highScore = Math.max(...scores);
  const lowScore = Math.min(...scores);

  const pointLeaders = winnersBy(players, (player) => player.score, "max");
  awards.push(
    award(
      "most-points",
      "Meeste punten",
      "De meeste punten",
      true,
      `${highScore} ${highScore === 1 ? "punt" : "punten"}`,
      pointLeaders,
    ),
  );

  if (players.length >= 2 && highScore !== lowScore) {
    const lastPlace = winnersBy(players, (player) => player.score, "min");
    awards.push(
      award(
        "last-place",
        "Slechtste speler",
        "De slechtste speler",
        false,
        `${lowScore} ${lowScore === 1 ? "punt" : "punten"}`,
        lastPlace,
      ),
    );
  }

  const withCorrect = players.filter((player) => player.fastestCorrectMs != null);
  if (withCorrect.length > 0) {
    const fastest = winnersBy(withCorrect, (player) => player.fastestCorrectMs ?? Infinity, "min");
    const fastestMs = fastest[0]?.fastestCorrectMs;
    const showFastest =
      fastestMs != null &&
      (players.length === 1 || distinctive(fastest, players.length) || withCorrect.length < players.length);
    if (showFastest && fastestMs != null) {
      awards.push(
        award(
          "fastest",
          "Snelste vingers",
          "De snelste vingers",
          true,
          formatSeconds(fastestMs),
          fastest,
        ),
      );
    }
  }

  const mostCorrect = winnersBy(players, (player) => player.correctCount, "max");
  const topCorrect = mostCorrect[0]?.correctCount ?? 0;
  if (topCorrect > 0 && (players.length === 1 || distinctive(mostCorrect, players.length))) {
    awards.push(
      award(
        "most-correct",
        "Meeste goede antwoorden",
        "De meeste goede antwoorden",
        true,
        `${topCorrect} van de ${questionCount} goed`,
        mostCorrect,
      ),
    );
  }

  const longest = winnersBy(players, (player) => player.longestStreak, "max");
  const topStreak = longest[0]?.longestStreak ?? 0;
  if (topStreak >= 2 && (players.length === 1 || distinctive(longest, players.length))) {
    awards.push(
      award(
        "longest-streak",
        "Langste reeks",
        "De langste reeks",
        false,
        `${topStreak} vragen op rij goed`,
        longest,
      ),
    );
  }

  const mostWrong = winnersBy(players, (player) => player.wrongCount, "max");
  const topWrong = mostWrong[0]?.wrongCount ?? 0;
  if (topWrong > 0 && (players.length === 1 || distinctive(mostWrong, players.length))) {
    awards.push(
      award(
        "unlucky",
        "Pechvogel",
        "De pechvogel",
        false,
        `${topWrong} ${topWrong === 1 ? "fout antwoord" : "foute antwoorden"}`,
        mostWrong,
      ),
    );
  }

  const mostUp = winnersBy(players, (player) => player.thumbsUpCount, "max");
  const topUp = mostUp[0]?.thumbsUpCount ?? 0;
  if (topUp > 0 && (players.length === 1 || distinctive(mostUp, players.length))) {
    awards.push(
      award(
        "most-thumbs-up",
        "Meeste duimen omhoog",
        "De meeste duimen omhoog",
        true,
        `${topUp} ${topUp === 1 ? "duim omhoog" : "duimen omhoog"}`,
        mostUp,
      ),
    );
  }

  const mostDown = winnersBy(players, (player) => player.thumbsDownCount, "max");
  const topDown = mostDown[0]?.thumbsDownCount ?? 0;
  if (topDown > 0 && (players.length === 1 || distinctive(mostDown, players.length))) {
    awards.push(
      award(
        "most-thumbs-down",
        "Meeste duimen omlaag",
        "De meeste duimen omlaag",
        true,
        `${topDown} ${topDown === 1 ? "duim omlaag" : "duimen omlaag"}`,
        mostDown,
      ),
    );
  }

  return awards;
}
