"use client";

import QRCode from "qrcode";
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { AnswerShape } from "@/components/AnswerShape";
import { AnswerExplanation } from "@/components/AnswerExplanation";
import { AwardsList } from "@/components/AwardsList";
import { BonusIntro } from "@/components/BonusIntro";
import { Confetti } from "@/components/Confetti";
import { FitText } from "@/components/FitText";
import { HostMenu } from "@/components/HostMenu";
import { HostReactions } from "@/components/HostReactions";
import { HostTimeline } from "@/components/HostTimeline";
import { KickAvatar } from "@/components/KickAvatar";
import { LeaderboardList } from "@/components/LeaderboardList";
import { useTheme } from "@/components/ThemeProvider";
import { createGame, fetchNetwork, hostAction, subscribeToGame } from "@/lib/client";
import { startLoungeMusic, stopLoungeMusic } from "@/lib/music";
import { parseQuiz, parseQuizJson } from "@/lib/quiz";
import { sounds, unlockAudio } from "@/lib/sounds";
import { BONUS_BADGE, countdownPhrase } from "@/lib/phrases";
import { nextTheme } from "@/lib/theme";
import { BONUS_INTRO_MS, LEADERBOARD_MS, REVEAL_MS } from "@/lib/timing";
import { ANSWER_STYLES, type PublicGameState, type Quiz } from "@/lib/types";

const HOST_KEY = "pubquiz-host";
const DEFAULT_QUIZ_FILE = "/quizzes/quiz-2026.json";
const BUILTIN_QUIZZES = [
  { file: DEFAULT_QUIZ_FILE, title: "Jaarquiz 2026" },
  { file: "/quizzes/quiz-luchtig.json", title: "Luchtige quiz" },
] as const;

type HostSession = { pin: string; hostToken: string };

export function HostApp() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizFile, setQuizFile] = useState(DEFAULT_QUIZ_FILE);
  const [quizError, setQuizError] = useState("");
  const [session, setSession] = useState<HostSession | null>(null);
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  const [now, setNow] = useState(0);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!quizFile) return;
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      setQuiz(null);
      setQuizError("");
    });
    fetch(quizFile)
      .then((response) => {
        if (!response.ok) throw new Error("Quiz laden mislukt");
        return response.json();
      })
      .then((raw) => {
        if (!cancelled) setQuiz(parseQuiz(raw));
      })
      .catch(() => {
        if (!cancelled) {
          setQuizError(
            quizFile === DEFAULT_QUIZ_FILE
              ? "De standaardquiz kon niet worden geladen"
              : "De gekozen quiz kon niet worden geladen",
          );
        }
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [quizFile]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = sessionStorage.getItem(HOST_KEY);
      if (saved) setSession(JSON.parse(saved) as HostSession);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!session) return;
    return subscribeToGame(
      session.pin,
      { role: "host", hostToken: session.hostToken },
      setState,
      setError,
    );
  }, [session]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (state?.theme) setTheme(state.theme);
  }, [setTheme, state?.theme]);

  useEffect(() => {
    if (!session) return;
    const styles = getComputedStyle(document.documentElement);
    const dark = styles.getPropertyValue("--qr-dark").trim() || "#1b0740";
    const light = styles.getPropertyValue("--qr-light").trim() || "#ffffff";
    fetchNetwork()
      .then(async ({ addresses, port }) => {
        const host = addresses[0] ?? window.location.hostname;
        const url = `http://${host}:${port}/play/${session.pin}`;
        setJoinUrl(url);
        setQr(await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark, light } }));
      })
      .catch(() => {
        const url = `${window.location.origin}/play/${session.pin}`;
        setJoinUrl(url);
        QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark, light } }).then(setQr);
      });
  }, [session, theme]);

  useEffect(() => {
    if (state?.phase === "countdown" || state?.phase === "bonus") sounds.go();
    if (state?.phase === "finished") sounds.podium();
  }, [state?.phase]);

  useEffect(() => {
    const startMusic = () => {
      void startLoungeMusic();
    };
    window.addEventListener("pointerdown", startMusic);
    return () => {
      window.removeEventListener("pointerdown", startMusic);
      stopLoungeMusic();
    };
  }, []);

  const remaining = useMemo(() => {
    if (!state?.question || !state.questionStartedAt || state.phase !== "question") return 0;
    const elapsed = (now - state.questionStartedAt) / 1000;
    return Math.max(0, Math.ceil(state.question.timeLimit - elapsed));
  }, [now, state]);

  const leaderboardRemaining = useMemo(() => {
    if (!state?.leaderboardEndsAt || state.phase !== "leaderboard") return 0;
    return Math.max(0, Math.ceil((state.leaderboardEndsAt - now) / 1000));
  }, [now, state]);

  const revealRemaining = useMemo(() => {
    if (!state?.revealEndsAt || state.phase !== "reveal") return 0;
    return Math.max(0, Math.ceil((state.revealEndsAt - now) / 1000));
  }, [now, state]);

  const bonusRemaining = useMemo(() => {
    if (!state?.bonusEndsAt || state.phase !== "bonus") return 0;
    return Math.max(0, Math.ceil((state.bonusEndsAt - now) / 1000));
  }, [now, state]);

  const timeline = useMemo(() => {
    if (!state) return { endsAt: null, durationMs: 0 };
    if (state.phase === "countdown" && state.countdownEndsAt) {
      return { endsAt: state.countdownEndsAt, durationMs: 3000 };
    }
    if (state.phase === "bonus" && state.bonusEndsAt) {
      return { endsAt: state.bonusEndsAt, durationMs: BONUS_INTRO_MS };
    }
    if (state.phase === "question" && state.question && state.questionStartedAt) {
      return {
        endsAt: state.questionStartedAt + state.question.timeLimit * 1000,
        durationMs: state.question.timeLimit * 1000,
      };
    }
    if (state.phase === "reveal" && state.revealEndsAt) {
      return { endsAt: state.revealEndsAt, durationMs: REVEAL_MS };
    }
    if (state.phase === "leaderboard" && state.leaderboardEndsAt) {
      return { endsAt: state.leaderboardEndsAt, durationMs: LEADERBOARD_MS };
    }
    return { endsAt: null, durationMs: 0 };
  }, [state]);

  async function startHosting() {
    if (!quiz) return;
    await unlockAudio();
    setError("");
    try {
      await startLoungeMusic();
      const created = await createGame(quiz, theme);
      const next = { pin: created.pin, hostToken: created.hostToken };
      sessionStorage.setItem(HOST_KEY, JSON.stringify(next));
      setSession(next);
      setState(created.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Starten mislukt");
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setQuizFile("");
      setQuiz(parseQuizJson(text));
      setQuizError("");
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "JSON kon niet worden gelezen");
    }
  }

  async function act(action: string, autoAdvance?: boolean, playerId?: string, next?: string) {
    if (!session) return;
    await unlockAudio();
    try {
      setState(await hostAction(session.pin, session.hostToken, action, autoAdvance, playerId, next));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Actie mislukt");
    }
  }

  function toggleTheme() {
    const upcoming = nextTheme(theme);
    setTheme(upcoming);
    if (session) void act("theme", undefined, undefined, upcoming);
  }

  function kick(playerId: string, name: string) {
    const confirmed = window.confirm(`${name} uit de quiz zetten?`);
    if (!confirmed) return;
    void act("kick", undefined, playerId);
  }

  function startNewLobby() {
    sessionStorage.removeItem(HOST_KEY);
    setSession(null);
    setState(null);
    setError("");
    setQr("");
    setJoinUrl("");
  }

  function restartCurrentGame() {
    const confirmed = window.confirm(
      "Spel opnieuw opstarten? Scores gaan terug naar 0 en iedereen komt weer in de lobby.",
    );
    if (!confirmed) return;
    void act("restart");
  }

  const autoAdvanceToggle = (
    <label className="mt-4 flex items-center gap-3 font-bold">
      <input
        type="checkbox"
        checked={Boolean(state?.autoAdvance)}
        onChange={(event) => act("autoAdvance", event.target.checked)}
        className="h-5 w-5 accent-[var(--ok)]"
      />
      Automatisch doorgaan
    </label>
  );

  if (!session || !state) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-3xl flex-1 flex-col px-6 py-8">
        <header className="mb-8 flex items-center justify-between">
          <p className="display text-3xl font-black">Host</p>
          <HostMenu onToggleTheme={toggleTheme} />
        </header>
        <div className="kahoot-card rounded-3xl p-6">
          <h1 className="mb-2 text-3xl font-black">{quiz?.title ?? "Quiz laden..."}</h1>
          <p className="muted mb-6">
            {quiz ? `${quiz.questions.length} vragen · standaard uit JSON` : "Even geduld"}
          </p>
          <div className="mb-4">
            <p className="mb-2 font-bold">Kies een quiz</p>
            <div className="flex flex-col gap-2">
              {BUILTIN_QUIZZES.map((item) => (
                <button
                  key={item.file}
                  type="button"
                  onClick={() => setQuizFile(item.file)}
                  className={`rounded-2xl px-4 py-3 text-left font-bold ${
                    quizFile === item.file ? "chip" : "chip-soft"
                  }`}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
          <label className="chip-soft mb-4 block rounded-2xl p-4 font-bold">
            Andere JSON laden
            <input type="file" accept="application/json,.json" onChange={onFile} className="mt-2 block w-full" />
          </label>
          {quizError ? <p className="warn mb-4 font-bold">{quizError}</p> : null}
          {error ? <p className="warn mb-4 font-bold">{error}</p> : null}
          <button
            type="button"
            onClick={startHosting}
            disabled={!quiz}
            className="btn-primary h-14 w-full rounded-2xl text-xl font-black disabled:opacity-50"
          >
            Lobby openen
          </button>
        </div>
      </main>
    );
  }

  const lockViewport =
    state.phase === "question" ||
    state.phase === "reveal" ||
    state.phase === "countdown" ||
    state.phase === "bonus";

  return (
    <main
      className={`mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-6 pb-8 ${
        lockViewport ? "game-viewport" : "min-h-full"
      }`}
    >
      <HostTimeline endsAt={timeline.endsAt} durationMs={timeline.durationMs} />
      <header className="mb-4 flex shrink-0 items-center justify-between gap-4 md:mb-6">
        <div>
          <p className="faint text-sm font-bold uppercase tracking-wide">{state.quizTitle}</p>
          <p className="display text-3xl font-black">Pincode {state.pin}</p>
        </div>
        <HostMenu
          autoAdvance={state.autoAdvance}
          canToggleAutoAdvance={state.phase !== "lobby" && state.phase !== "finished"}
          onToggleAutoAdvance={(enabled) => act("autoAdvance", enabled)}
          onToggleTheme={toggleTheme}
          onRestartGame={restartCurrentGame}
          onNewLobby={startNewLobby}
        />
      </header>

      {error ? <p className="warn mb-4 font-bold">{error}</p> : null}

      {state.phase === "lobby" ? (
        <section className="grid flex-1 items-start gap-6 lg:grid-cols-[340px_1fr]">
          <div className="kahoot-card rounded-3xl p-5 text-center">
            {qr ? (
              // QR is a generated data URL, so a plain img is the right fit here.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR-code om te joinen" className="field mx-auto rounded-2xl p-3" />
            ) : null}
            <p className="faint mt-4 text-sm font-bold">Scan om mee te doen</p>
            <p className="muted break-all text-sm">{joinUrl}</p>
          </div>
          <div className="kahoot-card rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="display text-2xl font-black">
                {state.playerCount} {state.playerCount === 1 ? "speler" : "spelers"}
              </h2>
              <button
                type="button"
                onClick={() => act("start")}
                className="btn-go rounded-2xl px-5 py-3 text-lg font-black"
              >
                Start quiz
              </button>
            </div>
            <div className="flex flex-wrap gap-3">
              {state.players.map((player) => (
                <span
                  key={player.id}
                  className="chip flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 font-black"
                >
                  <KickAvatar
                    avatar={player.avatar}
                    name={player.name}
                    className="h-10 w-10"
                    onKick={() => kick(player.id, player.name)}
                  />
                  {player.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {state.phase === "ready" ? (
        <section className="kahoot-card flex flex-1 flex-col rounded-3xl p-8">
          <h2 className="display mb-2 text-4xl font-black">Iedereen klaar?</h2>
          <p className="muted mb-6 text-xl">
            {state.readyCount} van {state.playerCount}{" "}
            {state.playerCount === 1 ? "speler heeft" : "spelers hebben"} op klaar gedrukt.
          </p>
          <div className="mb-8 flex flex-wrap gap-3">
            {state.players.map((player) => (
              <span
                key={player.id}
                className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 font-black ${player.ready ? "chip-ok" : "chip-soft"}`}
              >
                <KickAvatar
                  avatar={player.avatar}
                  name={player.name}
                  className="h-10 w-10"
                  onKick={() => kick(player.id, player.name)}
                />
                {player.name} {player.ready ? "✓" : ""}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => act("forceStart")}
            className="btn-primary mt-auto h-14 rounded-2xl text-xl font-black"
          >
            Toch starten
          </button>
        </section>
      ) : null}

      {state.phase === "bonus" ? (
        <section className="flex flex-1 flex-col">
          <BonusIntro remaining={state.autoAdvance ? bonusRemaining : 0} large />
          {!state.autoAdvance ? (
            <button
              type="button"
              onClick={() => act("next")}
              className="btn-primary mx-auto mt-4 h-14 rounded-2xl px-8 text-xl font-black"
            >
              Daar gaan we
            </button>
          ) : null}
        </section>
      ) : null}

      {state.phase === "countdown" ? (
        <section className="flex flex-1 items-center justify-center">
          <p className="display text-8xl font-black">{countdownPhrase(state.question?.index ?? 0)}</p>
        </section>
      ) : null}

      {state.phase === "question" && state.question ? (
        <section className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="muted font-bold">
                {state.question.category} · vraag {state.question.index + 1}/{state.question.total}
              </p>
              {state.question.bonus ? <p className="bonus-badge mt-2">{BONUS_BADGE}</p> : null}
            </div>
            <p className="timer-pill shrink-0 rounded-full px-4 py-1 text-2xl font-black">{remaining}</p>
          </div>
          <FitText
            as="h2"
            text={state.question.question}
            className="mb-3 min-w-0 shrink-0 text-2xl font-black leading-tight md:mb-4 md:text-4xl"
          />
          <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-2 md:gap-4">
            {state.question.answers.map((answer, index) => {
              const style = ANSWER_STYLES[index];
              return (
                <div
                  key={answer.id}
                  data-answer={index}
                  className="answer-tile flex min-h-0 items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 text-lg font-black md:gap-4 md:px-5 md:py-4 md:text-2xl"
                >
                  <AnswerShape shape={style.shape} />
                  <FitText
                    as="span"
                    text={answer.text}
                    maxLines={3}
                    minPx={13}
                    className="answer-copy flex-1 text-lg font-black leading-tight md:text-2xl"
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-3 shrink-0 font-bold">
            {state.players.filter((player) => player.answered).length}/{state.playerCount} antwoorden binnen
          </p>
          <div className="mt-3 flex shrink-0 flex-wrap gap-2">
            {state.players.map((player) => (
              <span
                key={player.id}
                className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm font-black ${player.answered ? "chip-ok" : "chip-soft"}`}
              >
                <KickAvatar
                  avatar={player.avatar}
                  name={player.name}
                  className="h-8 w-8"
                  onKick={() => kick(player.id, player.name)}
                />
                {player.name}
              </span>
            ))}
          </div>
          {autoAdvanceToggle}
        </section>
      ) : null}

      {state.phase === "reveal" && state.question ? (
        <section className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex shrink-0 items-start justify-between gap-4">
            <FitText
              as="h2"
              text={state.question.question}
              className="min-w-0 flex-1 text-2xl font-black leading-tight md:text-4xl"
            />
            {state.autoAdvance ? (
              <p className="timer-pill shrink-0 rounded-full px-4 py-1 text-2xl font-black">{revealRemaining}</p>
            ) : null}
          </div>
          <div className="mb-4 grid min-h-0 flex-1 gap-3 md:grid-cols-2">
            {state.question.answers.map((answer, index) => {
              const style = ANSWER_STYLES[index];
              return (
                <div
                  key={answer.id}
                  data-answer={index}
                  className={`answer-tile flex min-h-0 items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 text-lg font-black md:gap-4 md:px-5 md:py-4 md:text-2xl ${answer.correct ? "answer-correct" : "answer-wrong"}`}
                >
                  <AnswerShape shape={style.shape} />
                  <FitText
                    as="span"
                    text={answer.text}
                    maxLines={3}
                    minPx={13}
                    className="answer-copy flex-1 text-lg font-black leading-tight md:text-2xl"
                  />
                  {answer.correct ? <span className="answer-correct-badge">Juist</span> : null}
                </div>
              );
            })}
          </div>
          <div className="mt-auto shrink-0">
            <div className="mb-3 flex flex-wrap gap-2">
              {state.players.map((player) => {
                const correct = player.lastCorrect === true;
                return (
                  <span
                    key={player.id}
                    className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm font-black ${
                      correct ? "chip-ok" : "chip-bad"
                    }`}
                  >
                    <KickAvatar
                      avatar={player.avatar}
                      name={player.name}
                      className="h-8 w-8"
                      result={correct ? "correct" : "wrong"}
                      onKick={() => kick(player.id, player.name)}
                    />
                    {player.name}
                  </span>
                );
              })}
            </div>
            {state.autoAdvance ? (
              <p className="muted mb-3 font-bold">
                Tussenstand over {revealRemaining}{" "}
                {revealRemaining === 1 ? "seconde" : "seconden"}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => act("leaderboard")}
              className="btn-primary h-14 w-full rounded-2xl text-xl font-black"
            >
              Tussenstand
            </button>
            {autoAdvanceToggle}
          </div>
        </section>
      ) : null}

      {state.phase === "finished" ? <Confetti /> : null}

      {state.phase === "leaderboard" || state.phase === "finished" ? (
        <section className="kahoot-card flex flex-1 flex-col rounded-3xl p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="display text-4xl font-black">
              {state.phase === "finished" ? "Eindstand" : "Tussenstand"}
            </h2>
            {state.phase === "leaderboard" && state.autoAdvance ? (
              <p className="timer-pill rounded-full px-4 py-1 text-2xl font-black">
                {leaderboardRemaining}
              </p>
            ) : null}
          </div>
          {state.phase === "finished" ? <AwardsList awards={state.awards ?? []} /> : null}
          {state.phase === "leaderboard" ? (
            <AnswerExplanation text={state.question?.explanation} />
          ) : null}
          <LeaderboardList
            key={`${state.phase}-${state.question?.index ?? "end"}`}
            players={state.players}
            onKick={kick}
          />
          {state.phase === "leaderboard" && state.autoAdvance ? (
            <p className="muted mt-6 font-bold">
              Volgende vraag over {leaderboardRemaining}{" "}
              {leaderboardRemaining === 1 ? "seconde" : "seconden"}
            </p>
          ) : null}
          {state.phase === "leaderboard" && !state.autoAdvance ? (
            <button
              type="button"
              onClick={() => act("next")}
              className="btn-primary mt-auto h-14 rounded-2xl text-xl font-black"
            >
              Volgende vraag
            </button>
          ) : null}
          {state.phase === "leaderboard" ? autoAdvanceToggle : null}
        </section>
      ) : null}
      <HostReactions reactions={state.reactions} />
    </main>
  );
}
