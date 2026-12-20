"use client";

import QRCode from "qrcode";
import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { AnswerShape } from "@/components/AnswerShape";
import { AwardsList } from "@/components/AwardsList";
import { Confetti } from "@/components/Confetti";
import { HostMenu } from "@/components/HostMenu";
import { HostTimeline } from "@/components/HostTimeline";
import { KickAvatar } from "@/components/KickAvatar";
import { LeaderboardList } from "@/components/LeaderboardList";
import { useTheme } from "@/components/ThemeProvider";
import { createGame, fetchNetwork, hostAction, subscribeToGame } from "@/lib/client";
import { startLoungeMusic, stopLoungeMusic } from "@/lib/music";
import { parseQuiz, parseQuizJson } from "@/lib/quiz";
import { sounds, unlockAudio } from "@/lib/sounds";
import { countdownPhrase } from "@/lib/phrases";
import { nextTheme } from "@/lib/theme";
import { ANSWER_STYLES, type PublicGameState, type Quiz } from "@/lib/types";

const HOST_KEY = "pubquiz-host";

type HostSession = { pin: string; hostToken: string };

export function HostApp() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizError, setQuizError] = useState("");
  const [session, setSession] = useState<HostSession | null>(null);
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  const [now, setNow] = useState(0);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    fetch("/quizzes/quiz-2026.json")
      .then((response) => response.json())
      .then((raw) => setQuiz(parseQuiz(raw)))
      .catch(() => setQuizError("De standaardquiz kon niet worden geladen"));
  }, []);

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
    if (state?.phase === "countdown") sounds.go();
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

  const timeline = useMemo(() => {
    if (!state) return { endsAt: null, durationMs: 0 };
    if (state.phase === "countdown" && state.countdownEndsAt) {
      return { endsAt: state.countdownEndsAt, durationMs: 3000 };
    }
    if (state.phase === "question" && state.question && state.questionStartedAt) {
      return {
        endsAt: state.questionStartedAt + state.question.timeLimit * 1000,
        durationMs: state.question.timeLimit * 1000,
      };
    }
    if (state.phase === "reveal" && state.revealEndsAt) {
      return { endsAt: state.revealEndsAt, durationMs: 5000 };
    }
    if (state.phase === "leaderboard" && state.leaderboardEndsAt) {
      return { endsAt: state.leaderboardEndsAt, durationMs: 5000 };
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

  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-1 flex-col px-6 py-6 pb-8">
      <HostTimeline endsAt={timeline.endsAt} durationMs={timeline.durationMs} />
      <header className="mb-6 flex items-center justify-between gap-4">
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

      {state.phase === "countdown" ? (
        <section className="flex flex-1 items-center justify-center">
          <p className="display text-8xl font-black">{countdownPhrase(state.question?.index ?? 0)}</p>
        </section>
      ) : null}

      {state.phase === "question" && state.question ? (
        <section className="flex flex-1 flex-col">
          <div className="mb-4 flex items-center justify-between">
            <p className="muted font-bold">
              {state.question.category} · vraag {state.question.index + 1}/{state.question.total}
            </p>
            <p className="timer-pill rounded-full px-4 py-1 text-2xl font-black">{remaining}</p>
          </div>
          <h2 className="mb-6 text-4xl font-black leading-tight">{state.question.question}</h2>
          <div className="grid flex-1 gap-4 md:grid-cols-2">
            {state.question.answers.map((answer, index) => {
              const style = ANSWER_STYLES[index];
              return (
                <div
                  key={answer.id}
                  data-answer={index}
                  className="answer-tile flex items-center gap-4 rounded-2xl px-5 py-6 text-2xl font-black"
                >
                  <AnswerShape shape={style.shape} />
                  {answer.text}
                </div>
              );
            })}
          </div>
          <p className="mt-4 font-bold">
            {state.players.filter((player) => player.answered).length}/{state.playerCount} antwoorden binnen
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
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
        <section className="flex flex-1 flex-col">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-4xl font-black">{state.question.question}</h2>
            {state.autoAdvance ? (
              <p className="timer-pill rounded-full px-4 py-1 text-2xl font-black">{revealRemaining}</p>
            ) : null}
          </div>
          <div className="mb-4 grid gap-3 md:grid-cols-2">
            {state.question.answers.map((answer, index) => {
              const style = ANSWER_STYLES[index];
              return (
                <div
                  key={answer.id}
                  data-answer={index}
                  className={`answer-tile flex items-center gap-4 rounded-2xl px-5 py-4 text-2xl font-black ${answer.correct ? "answer-correct" : "answer-wrong"}`}
                >
                  <AnswerShape shape={style.shape} />
                  {answer.text}
                  {answer.correct ? <span className="answer-correct-badge">Juist</span> : null}
                </div>
              );
            })}
          </div>
          <div className="mt-auto">
            <div className="mb-3 flex flex-wrap gap-2">
              {state.players.map((player) => (
                <span
                  key={player.id}
                  className="chip-soft flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm font-black"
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
    </main>
  );
}
