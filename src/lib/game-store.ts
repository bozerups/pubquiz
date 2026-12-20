import { randomBytes, randomUUID } from "node:crypto";
import { buildAwards } from "./awards";
import { DEFAULT_AVATAR, parseAvatar, type AvatarId } from "./avatars";
import { parseTheme, type ThemeId } from "./theme";
import { BONUS_MULTIPLIER, isBonusQuestion, isFirstBonusQuestion } from "./bonus";
import { BONUS_INTRO_MS, LEADERBOARD_MS, REVEAL_MS } from "./timing";
import type {
  GamePhase,
  PublicGameState,
  PublicPlayer,
  PublicQuestion,
  PublicReaction,
  Quiz,
  ReactionValue,
} from "./types";

type Player = {
  id: string;
  name: string;
  avatar: AvatarId;
  score: number;
  ready: boolean;
  lastCorrect: boolean | null;
  lastPoints: number;
  skipQuestionIndex: number | null;
  correctCount: number;
  wrongCount: number;
  fastestCorrectMs: number | null;
  currentStreak: number;
  longestStreak: number;
  thumbsUpCount: number;
  thumbsDownCount: number;
};

type SubmittedAnswer = {
  answerId: string;
  at: number;
};

type Listener = (state: PublicGameState) => void;

type Game = {
  pin: string;
  hostToken: string;
  quiz: Quiz;
  phase: GamePhase;
  players: Map<string, Player>;
  departed: Map<string, Player>;
  questionIndex: number;
  questionStartedAt: number | null;
  countdownEndsAt: number | null;
  bonusEndsAt: number | null;
  autoAdvance: boolean;
  theme: ThemeId;
  revealEndsAt: number | null;
  leaderboardEndsAt: number | null;
  answers: Map<string, SubmittedAnswer>;
  reactions: PublicReaction[];
  votes: Map<string, ReactionValue>;
  listeners: Map<string, Listener>;
  timer: ReturnType<typeof setTimeout> | null;
};

const globalStore = globalThis as typeof globalThis & {
  __pubquizGames?: Map<string, Game>;
};

function games(): Map<string, Game> {
  if (!globalStore.__pubquizGames) {
    globalStore.__pubquizGames = new Map();
  }
  return globalStore.__pubquizGames;
}

function makePin(): string {
  for (let i = 0; i < 20; i += 1) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    if (!games().has(pin)) return pin;
  }
  throw new Error("Kon geen vrije pincode maken");
}

function currentQuestion(game: Game) {
  return game.quiz.questions[game.questionIndex] ?? null;
}

function emptyStats() {
  return {
    correctCount: 0,
    wrongCount: 0,
    fastestCorrectMs: null as number | null,
    currentStreak: 0,
    longestStreak: 0,
    thumbsUpCount: 0,
    thumbsDownCount: 0,
  };
}

function ensurePlayerStats(player: Player) {
  player.correctCount ??= 0;
  player.wrongCount ??= 0;
  player.fastestCorrectMs ??= null;
  player.currentStreak ??= 0;
  player.longestStreak ??= 0;
  player.thumbsUpCount ??= 0;
  player.thumbsDownCount ??= 0;
}

function resetPlayerStats(player: Player) {
  Object.assign(player, emptyStats());
}

function recordCorrect(player: Player, elapsedMs: number) {
  ensurePlayerStats(player);
  player.correctCount += 1;
  player.currentStreak += 1;
  player.longestStreak = Math.max(player.longestStreak, player.currentStreak);
  player.fastestCorrectMs =
    player.fastestCorrectMs == null ? elapsedMs : Math.min(player.fastestCorrectMs, elapsedMs);
}

function recordMiss(player: Player) {
  ensurePlayerStats(player);
  player.wrongCount += 1;
  player.currentStreak = 0;
}

function canReact(game: Game) {
  return game.phase === "leaderboard" || game.phase === "finished";
}

function awardsFor(game: Game) {
  if (game.phase !== "finished") return [];
  return buildAwards(
    [...game.players.values()].map((player) => {
      ensurePlayerStats(player);
      return {
        id: player.id,
        name: player.name,
        avatar: player.avatar ?? DEFAULT_AVATAR,
        score: player.score,
        correctCount: player.correctCount,
        wrongCount: player.wrongCount,
        fastestCorrectMs: player.fastestCorrectMs,
        longestStreak: player.longestStreak,
        thumbsUpCount: player.thumbsUpCount,
        thumbsDownCount: player.thumbsDownCount,
      };
    }),
    game.quiz.questions.length,
  );
}

function visibleScore(player: Player, hideRoundResult: boolean) {
  return hideRoundResult ? player.score - player.lastPoints : player.score;
}

function rankedPlayers(game: Game, hideRoundResult = false): PublicPlayer[] {
  return [...game.players.values()]
    .sort(
      (a, b) =>
        visibleScore(b, hideRoundResult) - visibleScore(a, hideRoundResult) ||
        a.name.localeCompare(b.name, "nl"),
    )
    .map((player, index) => ({
      id: player.id,
      name: player.name,
      avatar: player.avatar ?? DEFAULT_AVATAR,
      score: visibleScore(player, hideRoundResult),
      ready: player.ready,
      answered: game.answers.has(player.id) || !canAnswerQuestion(game, player),
      lastCorrect: hideRoundResult ? null : player.lastCorrect,
      lastPoints: hideRoundResult ? 0 : player.lastPoints,
      rank: index + 1,
    }));
}

function publicQuestion(game: Game, reveal: boolean): PublicQuestion | null {
  const question = currentQuestion(game);
  if (!question) return null;
  if (!["countdown", "bonus", "question", "reveal", "leaderboard", "finished"].includes(game.phase)) {
    return null;
  }
  return {
    id: question.id,
    category: question.category,
    question: question.question,
    timeLimit: question.timeLimit,
    index: game.questionIndex,
    total: game.quiz.questions.length,
    bonus: isBonusQuestion(game.questionIndex, game.quiz.questions.length),
    explanation:
      reveal && (game.phase === "leaderboard" || game.phase === "finished")
        ? question.explanation
        : undefined,
    answers: question.answers.map((answer) => ({
      id: answer.id,
      text: answer.text,
      correct: reveal ? answer.correct : undefined,
    })),
  };
}

function snapshot(game: Game, viewer?: { role: "host" | "player"; playerId?: string }): PublicGameState {
  const hostReveal = game.phase === "reveal" || game.phase === "leaderboard" || game.phase === "finished";
  const playerResultsVisible = game.phase === "leaderboard" || game.phase === "finished";
  const hideRoundResult = viewer?.role !== "host" && game.phase === "reveal";
  const players = rankedPlayers(game, hideRoundResult);
  const youPlayer = viewer?.playerId ? game.players.get(viewer.playerId) : undefined;
  const youPublic = youPlayer ? players.find((player) => player.id === youPlayer.id) : undefined;
  const showAnswers = viewer?.role === "host" ? hostReveal : playerResultsVisible;

  return {
    pin: game.pin,
    phase: game.phase,
    theme: parseTheme(game.theme),
    quizTitle: game.quiz.title,
    playerCount: game.players.size,
    readyCount: [...game.players.values()].filter((player) => player.ready).length,
    players,
    question: publicQuestion(game, showAnswers),
    questionStartedAt: game.questionStartedAt,
    countdownEndsAt: game.countdownEndsAt,
    bonusEndsAt: game.bonusEndsAt ?? null,
    autoAdvance: game.autoAdvance,
    revealEndsAt: game.revealEndsAt ?? null,
    leaderboardEndsAt: game.leaderboardEndsAt,
    awards: awardsFor(game),
    reactions:
      viewer?.role === "host" && canReact(game) ? gameReactions(game) : [],
    serverNow: Date.now(),
    you: youPublic
      ? {
          id: youPublic.id,
          name: youPublic.name,
          avatar: youPublic.avatar,
          score: youPublic.score,
          ready: youPublic.ready,
          answered: game.answers.has(youPublic.id),
          canAnswer: youPlayer ? canAnswerQuestion(game, youPlayer) : false,
          selectedAnswerId: game.answers.get(youPublic.id)?.answerId ?? null,
          lastCorrect: youPublic.lastCorrect,
          lastPoints: youPublic.lastPoints,
          rank: youPublic.rank,
          reaction: canReact(game) ? (gameVotes(game).get(youPublic.id) ?? null) : null,
        }
      : undefined,
  };
}

function emit(game: Game) {
  for (const [key, listener] of game.listeners) {
    const [role, playerId] = key.split(":");
    listener(
      snapshot(game, {
        role: role === "host" ? "host" : "player",
        playerId: playerId || undefined,
      }),
    );
  }
}

function clearTimer(game: Game) {
  if (game.timer) {
    clearTimeout(game.timer);
    game.timer = null;
  }
}

function requireGame(pin: string): Game {
  const game = games().get(pin);
  if (!game) throw new Error("Deze quiz bestaat niet of is al afgelopen");
  return game;
}

function requireHost(game: Game, hostToken: string) {
  if (game.hostToken !== hostToken) throw new Error("Alleen de host mag dit doen");
}

function scoreFor(elapsedMs: number, timeLimit: number, correct: boolean, bonus: boolean): number {
  if (!correct) return 0;
  const limitMs = timeLimit * 1000;
  const ratio = Math.min(1, Math.max(0, elapsedMs / limitMs));
  const base = Math.round(1000 * (1 - ratio / 2));
  return bonus ? base * BONUS_MULTIPLIER : base;
}

function showBonusIntro(game: Game) {
  clearTimer(game);
  game.phase = "bonus";
  game.countdownEndsAt = null;
  game.revealEndsAt = null;
  game.leaderboardEndsAt = null;
  game.bonusEndsAt = game.autoAdvance ? Date.now() + BONUS_INTRO_MS : null;
  emit(game);
  if (game.autoAdvance) {
    game.timer = setTimeout(() => beginCountdown(game), BONUS_INTRO_MS);
  }
}

function beginCountdown(game: Game) {
  clearTimer(game);
  game.phase = "countdown";
  game.countdownEndsAt = Date.now() + 3000;
  game.bonusEndsAt = null;
  game.revealEndsAt = null;
  game.leaderboardEndsAt = null;
  game.questionStartedAt = null;
  game.answers = new Map();
  for (const player of game.players.values()) {
    player.lastCorrect = null;
    player.lastPoints = 0;
  }
  emit(game);
  game.timer = setTimeout(() => beginQuestion(game), 3000);
}

function beginQuestion(game: Game) {
  const question = currentQuestion(game);
  if (!question) {
    finishGame(game);
    return;
  }
  clearTimer(game);
  game.phase = "question";
  game.countdownEndsAt = null;
  game.revealEndsAt = null;
  game.questionStartedAt = Date.now();
  game.answers = new Map();
  clearReactions(game);
  for (const player of game.players.values()) {
    player.skipQuestionIndex = null;
  }
  emit(game);
  game.timer = setTimeout(() => revealQuestion(game), question.timeLimit * 1000);
}

function canAnswerQuestion(game: Game, player: Player) {
  return player.skipQuestionIndex !== game.questionIndex;
}

function allPlayersAnswered(game: Game) {
  const waiting = [...game.players.values()].filter((player) => canAnswerQuestion(game, player));
  return waiting.length > 0 && waiting.every((player) => game.answers.has(player.id));
}

function advanceFromLeaderboard(game: Game) {
  if (game.phase !== "leaderboard") return;
  if (game.questionIndex >= game.quiz.questions.length - 1) {
    finishGame(game);
    return;
  }
  game.questionIndex += 1;
  if (isFirstBonusQuestion(game.questionIndex, game.quiz.questions.length)) {
    showBonusIntro(game);
    return;
  }
  beginCountdown(game);
}

function scheduleRevealAdvance(game: Game) {
  clearTimer(game);
  game.revealEndsAt = Date.now() + REVEAL_MS;
  emit(game);
  game.timer = setTimeout(() => showLeaderboard(game), REVEAL_MS);
}

function showLeaderboard(game: Game) {
  if (game.phase !== "reveal" && game.phase !== "leaderboard") return;
  clearTimer(game);
  game.phase = "leaderboard";
  game.revealEndsAt = null;
  if (game.autoAdvance) {
    game.leaderboardEndsAt = Date.now() + LEADERBOARD_MS;
    emit(game);
    game.timer = setTimeout(() => advanceFromLeaderboard(game), LEADERBOARD_MS);
    return;
  }
  game.leaderboardEndsAt = null;
  emit(game);
}

function revealQuestion(game: Game) {
  if (game.phase !== "question") return;
  const question = currentQuestion(game);
  if (!question) return;
  clearTimer(game);
  game.phase = "reveal";
  const started = game.questionStartedAt ?? Date.now();

  for (const player of game.players.values()) {
    const submitted = game.answers.get(player.id);
    if (!submitted) {
      player.lastCorrect = false;
      player.lastPoints = 0;
      recordMiss(player);
      continue;
    }
    const chosen = question.answers.find((answer) => answer.id === submitted.answerId);
    const correct = Boolean(chosen?.correct);
    const elapsedMs = submitted.at - started;
    const points = scoreFor(
      elapsedMs,
      question.timeLimit,
      correct,
      isBonusQuestion(game.questionIndex, game.quiz.questions.length),
    );
    player.lastCorrect = correct;
    player.lastPoints = points;
    player.score += points;
    if (correct) recordCorrect(player, elapsedMs);
    else recordMiss(player);
  }

  if (game.autoAdvance) {
    scheduleRevealAdvance(game);
    return;
  }

  game.revealEndsAt = null;
  emit(game);
}

function finishGame(game: Game) {
  clearTimer(game);
  game.phase = "finished";
  game.countdownEndsAt = null;
  game.revealEndsAt = null;
  game.leaderboardEndsAt = null;
  clearReactions(game);
  emit(game);
}

function restartGame(game: Game) {
  clearTimer(game);
  game.phase = "lobby";
  game.questionIndex = 0;
  game.questionStartedAt = null;
  game.countdownEndsAt = null;
  game.bonusEndsAt = null;
  game.revealEndsAt = null;
  game.leaderboardEndsAt = null;
  game.answers = new Map();
  game.departed = new Map();
  clearReactions(game);
  for (const player of game.players.values()) {
    player.score = 0;
    player.ready = false;
    player.lastCorrect = null;
    player.lastPoints = 0;
    player.skipQuestionIndex = null;
    resetPlayerStats(player);
  }
  emit(game);
}

export function createGame(quiz: Quiz, theme?: unknown) {
  const pin = makePin();
  const hostToken = randomBytes(16).toString("hex");
  const game: Game = {
    pin,
    hostToken,
    quiz,
    phase: "lobby",
    players: new Map(),
    departed: new Map(),
    questionIndex: 0,
    questionStartedAt: null,
    countdownEndsAt: null,
    bonusEndsAt: null,
    autoAdvance: false,
    theme: parseTheme(theme),
    revealEndsAt: null,
    leaderboardEndsAt: null,
    answers: new Map(),
    reactions: [],
    votes: new Map(),
    listeners: new Map(),
    timer: null,
  };
  games().set(pin, game);
  return { pin, hostToken, state: snapshot(game, { role: "host" }) };
}

export function getGameState(pin: string, viewer?: { role: "host" | "player"; playerId?: string; hostToken?: string }) {
  const game = requireGame(pin);
  if (viewer?.role === "host") requireHost(game, viewer.hostToken ?? "");
  return snapshot(game, viewer);
}

function departedPlayers(game: Game) {
  if (!game.departed) game.departed = new Map();
  return game.departed;
}

function gameReactions(game: Game) {
  if (!game.reactions) game.reactions = [];
  return game.reactions;
}

function gameVotes(game: Game) {
  if (!game.votes) game.votes = new Map();
  return game.votes;
}

function clearReactions(game: Game) {
  game.reactions = [];
  game.votes = new Map();
}

function parseReaction(value: unknown): ReactionValue {
  if (value === "up" || value === "down") return value;
  throw new Error("Kies duim omhoog of omlaag");
}

function restoreDepartedPlayer(game: Game, player: Player, avatar?: string) {
  departedPlayers(game).delete(player.name.toLowerCase());
  ensurePlayerStats(player);
  player.avatar = parseAvatar(avatar ?? player.avatar);
  player.ready = game.phase !== "ready" ? player.ready : false;
  player.skipQuestionIndex = game.phase === "question" ? game.questionIndex : null;
  game.players.set(player.id, player);
  emit(game);
  return { playerId: player.id, state: snapshot(game, { role: "player", playerId: player.id }) };
}

export function joinGame(pin: string, name: string, existingPlayerId?: string, avatar?: string) {
  const game = requireGame(pin);
  const trimmed = name.trim().slice(0, 16);
  if (trimmed.length < 1) throw new Error("Vul een naam in");

  if (existingPlayerId && game.players.has(existingPlayerId)) {
    const player = game.players.get(existingPlayerId)!;
    if (!player.avatar) player.avatar = DEFAULT_AVATAR;
    return { playerId: player.id, state: snapshot(game, { role: "player", playerId: player.id }) };
  }

  const taken = [...game.players.values()].some(
    (player) => player.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (taken) throw new Error("Deze naam is al in gebruik");

  const returning = departedPlayers(game).get(trimmed.toLowerCase());
  if (returning) {
    if (game.players.size >= 50) throw new Error("De lobby is vol");
    return restoreDepartedPlayer(game, returning, avatar);
  }

  if (game.phase !== "lobby") {
    throw new Error("De quiz is al begonnen");
  }

  if (game.players.size >= 50) throw new Error("De lobby is vol");

  const player: Player = {
    id: randomUUID(),
    name: trimmed,
    avatar: parseAvatar(avatar),
    score: 0,
    ready: false,
    lastCorrect: null,
    lastPoints: 0,
    skipQuestionIndex: null,
    ...emptyStats(),
  };
  game.players.set(player.id, player);
  emit(game);
  return { playerId: player.id, state: snapshot(game, { role: "player", playerId: player.id }) };
}

export function setAvatar(pin: string, playerId: string, avatar: string) {
  const game = requireGame(pin);
  if (game.phase !== "lobby") throw new Error("Je kunt je avatar nu niet meer wijzigen");
  const player = game.players.get(playerId);
  if (!player) throw new Error("Speler niet gevonden");
  player.avatar = parseAvatar(avatar);
  emit(game);
  return snapshot(game, { role: "player", playerId });
}

export function markReady(pin: string, playerId: string) {
  const game = requireGame(pin);
  if (game.phase !== "ready") throw new Error("Je kunt nu nog niet op klaar drukken");
  const player = game.players.get(playerId);
  if (!player) throw new Error("Speler niet gevonden");
  player.ready = true;
  emit(game);

  const everyoneReady =
    game.players.size > 0 && [...game.players.values()].every((entry) => entry.ready);
  if (everyoneReady) beginCountdown(game);

  return snapshot(game, { role: "player", playerId });
}

export function submitAnswer(pin: string, playerId: string, answerId: string) {
  const game = requireGame(pin);
  if (game.phase !== "question") throw new Error("Er is nu geen vraag open");
  const player = game.players.get(playerId);
  if (!player) throw new Error("Speler niet gevonden");
  if (!canAnswerQuestion(game, player)) {
    throw new Error("Je kunt deze vraag niet meer beantwoorden");
  }
  if (game.answers.has(playerId)) throw new Error("Je hebt al geantwoord");

  const question = currentQuestion(game);
  if (!question?.answers.some((answer) => answer.id === answerId)) {
    throw new Error("Ongeldig antwoord");
  }

  game.answers.set(playerId, { answerId, at: Date.now() });
  emit(game);

  if (allPlayersAnswered(game)) {
    revealQuestion(game);
  }

  return snapshot(game, { role: "player", playerId });
}

function removePlayer(game: Game, playerId: string, allowRejoin = false) {
  const player = game.players.get(playerId);
  if (!player) throw new Error("Speler niet gevonden");
  game.players.delete(playerId);
  game.answers.delete(playerId);
  if (allowRejoin) {
    player.skipQuestionIndex = null;
    departedPlayers(game).set(player.name.toLowerCase(), player);
  }

  if (game.phase === "ready") {
    const everyoneReady =
      game.players.size > 0 && [...game.players.values()].every((entry) => entry.ready);
    if (everyoneReady) {
      beginCountdown(game);
      return;
    }
  }

  if (game.phase === "question" && allPlayersAnswered(game)) {
    revealQuestion(game);
    return;
  }

  emit(game);
}

export function hostAction(
  pin: string,
  hostToken: string,
  action: string,
  autoAdvance?: boolean,
  playerId?: string,
  theme?: unknown,
) {
  const game = requireGame(pin);
  requireHost(game, hostToken);

  if (action === "start") {
    if (game.phase !== "lobby") throw new Error("De quiz is al gestart");
    if (game.players.size === 0) throw new Error("Er zijn nog geen spelers");
    game.phase = "ready";
    for (const player of game.players.values()) player.ready = false;
    emit(game);
  } else if (action === "forceStart") {
    if (game.phase !== "ready") throw new Error("De ready-check loopt niet");
    beginCountdown(game);
  } else if (action === "reveal") {
    if (game.phase !== "question") throw new Error("Er is geen vraag om te sluiten");
    revealQuestion(game);
  } else if (action === "leaderboard") {
    if (game.phase !== "reveal") throw new Error("Toon eerst het antwoord");
    showLeaderboard(game);
  } else if (action === "next") {
    if (game.phase === "bonus") {
      beginCountdown(game);
      return snapshot(game, { role: "host" });
    }
    if (game.phase !== "leaderboard" && game.phase !== "reveal") {
      throw new Error("Ga eerst naar de tussenstand");
    }
    if (game.phase === "reveal") {
      showLeaderboard(game);
      return snapshot(game, { role: "host" });
    }
    if (game.autoAdvance && game.leaderboardEndsAt && Date.now() < game.leaderboardEndsAt) {
      throw new Error("De tussenstand blijft nog even staan");
    }
    advanceFromLeaderboard(game);
  } else if (action === "restart") {
    restartGame(game);
  } else if (action === "kick") {
    if (!playerId) throw new Error("Kies een speler om te kicken");
    removePlayer(game, playerId, false);
  } else if (action === "autoAdvance") {
    game.autoAdvance = Boolean(autoAdvance);
    if (game.autoAdvance && game.phase === "reveal") {
      scheduleRevealAdvance(game);
    } else if (game.autoAdvance && game.phase === "leaderboard" && !game.leaderboardEndsAt) {
      showLeaderboard(game);
    } else if (game.autoAdvance && game.phase === "bonus" && !game.bonusEndsAt) {
      showBonusIntro(game);
    } else if (!game.autoAdvance && game.phase === "bonus") {
      clearTimer(game);
      game.bonusEndsAt = null;
      emit(game);
    } else if (!game.autoAdvance && game.phase === "reveal") {
      clearTimer(game);
      game.revealEndsAt = null;
      emit(game);
    } else if (!game.autoAdvance && game.phase === "leaderboard") {
      clearTimer(game);
      game.leaderboardEndsAt = null;
      emit(game);
    } else {
      emit(game);
    }
  } else if (action === "theme") {
    game.theme = parseTheme(theme);
    emit(game);
  } else {
    throw new Error("Onbekende actie");
  }

  return snapshot(game, { role: "host" });
}

export function reactToLeaderboard(pin: string, playerId: string, value: unknown) {
  const game = requireGame(pin);
  if (!canReact(game)) throw new Error("Je kunt nu geen duim geven");
  const player = game.players.get(playerId);
  if (!player) throw new Error("Speler niet gevonden");
  const reaction = parseReaction(value);
  ensurePlayerStats(player);
  const previous = gameVotes(game).get(playerId);
  if (previous !== reaction) {
    if (previous === "up") player.thumbsUpCount = Math.max(0, player.thumbsUpCount - 1);
    if (previous === "down") player.thumbsDownCount = Math.max(0, player.thumbsDownCount - 1);
    if (reaction === "up") player.thumbsUpCount += 1;
    else player.thumbsDownCount += 1;
  }
  gameVotes(game).set(playerId, reaction);
  gameReactions(game).push({
    id: randomUUID(),
    playerId: player.id,
    name: player.name,
    avatar: player.avatar ?? DEFAULT_AVATAR,
    value: reaction,
    at: Date.now(),
  });
  if (game.reactions.length > 40) game.reactions = game.reactions.slice(-40);
  emit(game);
  return snapshot(game, { role: "player", playerId });
}

export function leaveGame(pin: string, playerId: string) {
  const game = requireGame(pin);
  if (!game.players.has(playerId)) {
    return snapshot(game, { role: "player", playerId });
  }
  removePlayer(game, playerId, true);
  return snapshot(game, { role: "player" });
}

export function subscribe(
  pin: string,
  key: string,
  listener: Listener,
  viewer: { role: "host" | "player"; playerId?: string; hostToken?: string },
) {
  const game = requireGame(pin);
  if (viewer.role === "host") requireHost(game, viewer.hostToken ?? "");
  game.listeners.set(key, listener);
  listener(snapshot(game, viewer));
  return () => {
    game.listeners.delete(key);
  };
}
