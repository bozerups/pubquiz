"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { AnswerShape } from "@/components/AnswerShape";
import { AvatarPicker } from "@/components/AvatarPicker";
import { LeaderboardList } from "@/components/LeaderboardList";
import { MuteButton } from "@/components/MuteButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";
import { joinGame, markReady, setAvatar, submitAnswer, subscribeToGame } from "@/lib/client";
import { DEFAULT_AVATAR, isAvatarId, type AvatarId } from "@/lib/avatars";
import { sounds, unlockAudio } from "@/lib/sounds";
import { answeredPhrase, countdownPhrase, waitingPhrase } from "@/lib/phrases";
import { ANSWER_STYLES, type PublicGameState } from "@/lib/types";

export function PlayApp({ pin }: { pin: string }) {
  const storageKey = `pubquiz-player-${pin}`;
  const [name, setName] = useState("");
  const [avatar, setAvatarChoice] = useState<AvatarId>(DEFAULT_AVATAR);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [now, setNow] = useState(0);
  const { setTheme } = useTheme();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const savedAvatar = localStorage.getItem("pubquiz-avatar");
      if (savedAvatar && isAvatarId(savedAvatar)) setAvatarChoice(savedAvatar);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return;
    const parsed = JSON.parse(saved) as { playerId: string; name: string; avatar?: string };
    joinGame(pin, parsed.name, parsed.playerId, parsed.avatar)
      .then((result) => {
        setPlayerId(result.playerId);
        setState(result.state);
        if (result.state.you?.avatar && isAvatarId(result.state.you.avatar)) {
          setAvatarChoice(result.state.you.avatar);
        }
      })
      .catch(() => localStorage.removeItem(storageKey));
  }, [pin, storageKey]);

  useEffect(() => {
    if (!playerId) return;
    return subscribeToGame(pin, { role: "player", playerId }, setState, setError);
  }, [pin, playerId]);

  useEffect(() => {
    if (!playerId || !state || state.you) return;
    localStorage.removeItem(storageKey);
    setPlayerId(null);
    setState(null);
    setError("Je bent uit de quiz gezet");
  }, [playerId, state, storageKey]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (state?.theme) setTheme(state.theme);
  }, [setTheme, state?.theme]);

  useEffect(() => {
    if (state?.phase === "question") sounds.tick();
    if (state?.phase === "leaderboard" && state.you?.lastCorrect) sounds.correct();
    if (state?.phase === "leaderboard" && state.you && state.you.lastCorrect === false) sounds.wrong();
    if (state?.phase === "finished") sounds.podium();
  }, [state?.phase, state?.you, state?.you?.lastCorrect]);

  const remaining = useMemo(() => {
    if (!state?.question || !state.questionStartedAt || state.phase !== "question") return 0;
    const elapsed = (now - state.questionStartedAt) / 1000;
    return Math.max(0, Math.ceil(state.question.timeLimit - elapsed));
  }, [now, state]);

  const leaderboardRemaining = useMemo(() => {
    if (!state?.leaderboardEndsAt || state.phase !== "leaderboard") return 0;
    return Math.max(0, Math.ceil((state.leaderboardEndsAt - now) / 1000));
  }, [now, state]);

  async function joinLobby() {
    if (joining) return;
    setError("");
    setJoining(true);
    void unlockAudio();
    try {
      const result = await joinGame(pin, name, undefined, avatar);
      localStorage.setItem(
        storageKey,
        JSON.stringify({ playerId: result.playerId, name: name.trim(), avatar }),
      );
      localStorage.setItem("pubquiz-avatar", avatar);
      setPlayerId(result.playerId);
      setState(result.state);
      sounds.join();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Joinen mislukt");
    } finally {
      setJoining(false);
    }
  }

  async function onJoin(event: FormEvent) {
    event.preventDefault();
    await joinLobby();
  }

  async function onPickAvatar(next: AvatarId) {
    setAvatarChoice(next);
    localStorage.setItem("pubquiz-avatar", next);
    if (!playerId || state?.phase !== "lobby") return;
    try {
      const nextState = await setAvatar(pin, playerId, next);
      setState(nextState);
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { playerId: string; name: string };
        localStorage.setItem(storageKey, JSON.stringify({ ...parsed, avatar: next }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Avatar wijzigen mislukt");
    }
  }

  async function onReady() {
    if (!playerId) return;
    await unlockAudio();
    try {
      setState(await markReady(pin, playerId));
      sounds.ready();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Klaarzetten mislukt");
    }
  }

  async function onAnswer(answerId: string) {
    if (!playerId) return;
    await unlockAudio();
    try {
      setState(await submitAnswer(pin, playerId, answerId));
      sounds.lock();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Antwoord mislukt");
    }
  }

  if (!playerId || !state) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
        <div className="mb-6 flex items-center justify-between gap-2">
          <p className="display text-2xl font-black">Pincode {pin}</p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <MuteButton />
          </div>
        </div>
        <form onSubmit={onJoin} className="kahoot-card space-y-4 rounded-3xl p-6">
          <h1 className="text-3xl font-black">Kies je naam</h1>
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 16))}
            placeholder="Bijvoorbeeld Sam"
            className="field h-14 w-full rounded-2xl px-4 text-xl font-black outline-none"
          />
          <AvatarPicker value={avatar} onChange={setAvatarChoice} />
          {error ? <p className="warn font-bold">{error}</p> : null}
          <button
            type="button"
            onClick={() => void joinLobby()}
            disabled={joining}
            className="btn-go h-14 w-full rounded-2xl text-lg font-black disabled:opacity-60"
          >
            {joining ? "Bezig..." : "Join lobby"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col px-4 py-5">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AnimalAvatar id={state.you?.avatar} className="h-12 w-12" />
          <div>
            <p className="faint text-sm font-bold">{state.you?.name}</p>
            <p className="text-xl font-black">{state.you?.score ?? 0} punten</p>
          </div>
        </div>
        <MuteButton />
      </header>
      {error ? <p className="warn mb-3 font-bold">{error}</p> : null}

      {state.phase === "lobby" ? (
        <section className="kahoot-card flex flex-1 flex-col rounded-3xl p-6">
          <div className="mb-5 text-center">
            <AnimalAvatar id={state.you?.avatar} className="mx-auto mb-3 h-24 w-24" />
            <h1 className="mb-2 text-4xl font-black">Je zit in de lobby</h1>
            <p className="muted text-lg">Wacht tot de host de quiz start.</p>
          </div>
          <AvatarPicker
            value={isAvatarId(state.you?.avatar ?? "") ? (state.you!.avatar as AvatarId) : avatar}
            onChange={onPickAvatar}
          />
        </section>
      ) : null}

      {state.phase === "ready" ? (
        <section className="flex flex-1 flex-col items-center justify-center">
          {state.you?.ready ? (
            <div className="kahoot-card rounded-3xl p-8 text-center">
              <AnimalAvatar id={state.you?.avatar} className="mx-auto mb-4 h-20 w-20" />
              <h1 className="text-4xl font-black">Je bent klaar</h1>
              <p className="muted mt-3 text-lg">Wachten op de anderen...</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={onReady}
              className="btn-go h-40 w-full rounded-3xl text-4xl font-black"
            >
              Ik ben klaar!
            </button>
          )}
        </section>
      ) : null}

      {state.phase === "countdown" ? (
        <section className="flex flex-1 items-center justify-center">
          <p className="display text-6xl font-black">{countdownPhrase(state.question?.index ?? 0)}</p>
        </section>
      ) : null}

      {state.phase === "question" && state.question ? (
        <section className="flex flex-1 flex-col">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-bold">
              Vraag {state.question.index + 1}/{state.question.total}
            </p>
            <p className="timer-pill rounded-full px-3 py-1 font-black">{remaining}</p>
          </div>
          <p className="mb-4 text-lg font-bold">{state.question.question}</p>
          {state.you?.answered ? (
            <div className="kahoot-card flex flex-1 items-center justify-center rounded-3xl p-8 text-center">
              <p className="text-3xl font-black">{answeredPhrase(state.question?.index ?? 0)}</p>
            </div>
          ) : (
            <div className="grid min-h-[52vh] flex-1 grid-cols-2 gap-3">
              {state.question.answers.map((answer, index) => {
                const style = ANSWER_STYLES[index];
                return (
                  <button
                    key={answer.id}
                    type="button"
                    data-answer={index}
                    onClick={() => onAnswer(answer.id)}
                    className="answer-tile flex min-h-32 flex-col items-center justify-center gap-3 rounded-2xl p-4 text-lg font-black"
                  >
                    <AnswerShape shape={style.shape} />
                    {answer.text}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {state.phase === "reveal" ? (
        <section className="kahoot-card flex flex-1 flex-col items-center justify-center rounded-3xl p-8 text-center">
          <h1 className="text-4xl font-black">{answeredPhrase(state.question?.index ?? 0)}</h1>
          <p className="muted mt-3 text-lg">{waitingPhrase(state.question?.index ?? 0)}</p>
        </section>
      ) : null}

      {state.phase === "leaderboard" || state.phase === "finished" ? (
        <section className="kahoot-card flex flex-1 flex-col rounded-3xl p-6">
          {state.phase === "leaderboard" ? (
            <div
              className={`mb-5 rounded-2xl px-4 py-4 text-center ${state.you?.lastCorrect ? "ok-fill" : "bad-fill"}`}
            >
              <p className="text-3xl font-black">{state.you?.lastCorrect ? "Goed!" : "Helaas"}</p>
              <p className="mt-1 text-xl font-black">+{state.you?.lastPoints ?? 0}</p>
            </div>
          ) : null}
          <div className="mb-2 flex items-center justify-between gap-3">
            <h1 className="text-3xl font-black">
              {state.phase === "finished" ? "Eindstand" : "Tussenstand"}
            </h1>
            {state.phase === "leaderboard" && state.autoAdvance ? (
              <p className="timer-pill rounded-full px-3 py-1 font-black">
                {leaderboardRemaining}
              </p>
            ) : null}
          </div>
          <LeaderboardList
            key={`${state.phase}-${state.question?.index ?? "end"}`}
            players={state.players}
            compact
            youId={state.you?.id}
          />
        </section>
      ) : null}
    </main>
  );
}
