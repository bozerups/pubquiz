"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AnswerExplanation } from "@/components/AnswerExplanation";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import { AvatarPicker } from "@/components/AvatarPicker";
import { PlayerAnswerGrid } from "@/components/PlayerAnswerGrid";
import { AwardsList } from "@/components/AwardsList";
import { BonusIntro } from "@/components/BonusIntro";
import { Confetti } from "@/components/Confetti";
import { FitText } from "@/components/FitText";
import { LeaderboardList } from "@/components/LeaderboardList";
import { PinSwitcher } from "@/components/PinSwitcher";
import { PlayerMenu } from "@/components/PlayerMenu";
import { ReactionButtons } from "@/components/ReactionButtons";
import { useTheme } from "@/components/ThemeProvider";
import { joinGame, leaveGame, markReady, reactToLeaderboard, setAvatar, submitAnswer, subscribeToGame } from "@/lib/client";
import { DEFAULT_AVATAR, isAvatarId, type AvatarId } from "@/lib/avatars";
import { sounds, unlockAudio } from "@/lib/sounds";
import { answeredPhrase, BONUS_BADGE, countdownPhrase, waitingPhrase } from "@/lib/phrases";
import { type PublicGameState, type ReactionValue } from "@/lib/types";

const JOIN_DRAFT_KEY = "pubquiz-join-draft";

function saveJoinDraft(name: string, avatar: AvatarId) {
  sessionStorage.setItem(JOIN_DRAFT_KEY, JSON.stringify({ name, avatar }));
}

export function PlayApp({ pin }: { pin: string }) {
  const storageKey = `pubquiz-player-${pin}`;
  const [name, setName] = useState("");
  const [avatar, setAvatarChoice] = useState<AvatarId>(DEFAULT_AVATAR);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [now, setNow] = useState(0);
  const [pinMissing, setPinMissing] = useState(false);
  const [sessionPin, setSessionPin] = useState(pin);
  const leavingRef = useRef(false);
  const { setTheme } = useTheme();

  if (pin !== sessionPin) {
    setSessionPin(pin);
    setPlayerId(null);
    setState(null);
    setError("");
    setJoining(false);
    setPinMissing(false);
  }

  useEffect(() => {
    leavingRef.current = false;
  }, [pin]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const draftRaw = sessionStorage.getItem(JOIN_DRAFT_KEY);
      if (draftRaw) {
        const draft = JSON.parse(draftRaw) as { name?: string; avatar?: string };
        if (draft.name) setName(draft.name.slice(0, 16));
        if (draft.avatar && isAvatarId(draft.avatar)) {
          setAvatarChoice(draft.avatar);
          return;
        }
      }
      const savedAvatar = localStorage.getItem("pubquiz-avatar");
      if (savedAvatar && isAvatarId(savedAvatar)) setAvatarChoice(savedAvatar);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (playerId) return;
    let cancelled = false;
    fetch(`/api/games/${pin}?role=player`)
      .then((response) => {
        if (!cancelled) setPinMissing(!response.ok);
      })
      .catch(() => {
        if (!cancelled) setPinMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [pin, playerId]);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return;
    const parsed = JSON.parse(saved) as { playerId: string; name: string; avatar?: string };
    joinGame(pin, parsed.name, parsed.playerId, parsed.avatar)
      .then((result) => {
        leavingRef.current = false;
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
    return subscribeToGame(
      pin,
      { role: "player", playerId },
      (next) => {
        setError((current) =>
          current === "Verbinding verbroken. Probeer de pagina te vernieuwen." ? "" : current,
        );
        setState(next);
      },
      setError,
    );
  }, [pin, playerId]);

  useEffect(() => {
    if (leavingRef.current || !playerId || !state || state.you) return;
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
    if (!now) return state.question.timeLimit;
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
      sessionStorage.removeItem(JOIN_DRAFT_KEY);
      leavingRef.current = false;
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

  async function leaveCurrentGame() {
    const leaveName = (state?.you?.name ?? name).slice(0, 16);
    const leaveAvatar = isAvatarId(state?.you?.avatar ?? "")
      ? (state!.you!.avatar as AvatarId)
      : avatar;
    saveJoinDraft(leaveName, leaveAvatar);
    if (leaveName) setName(leaveName);
    setAvatarChoice(leaveAvatar);
    if (!playerId) return;
    leavingRef.current = true;
    try {
      await leaveGame(pin, playerId);
    } catch {
      // Still leave the local session if the server leave fails.
    }
    localStorage.removeItem(storageKey);
  }

  async function onLeaveGame() {
    await leaveCurrentGame();
    setPlayerId(null);
    setState(null);
    setError("");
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
    void unlockAudio();
    try {
      setState(await submitAnswer(pin, playerId, answerId));
      sounds.lock();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Antwoord mislukt");
    }
  }

  async function onReact(value: ReactionValue) {
    if (!playerId) return;
    try {
      setState(await reactToLeaderboard(pin, playerId, value));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Duim geven mislukt");
    }
  }

  if (!playerId || !state) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
        <div className="mb-6 flex items-start justify-between gap-2">
          <PinSwitcher
            pin={pin}
            startEditing={pinMissing}
            notice={pinMissing ? "Deze pincode bestaat niet" : ""}
            onBeforeChange={() => saveJoinDraft(name, avatar)}
          />
          <PlayerMenu
            pin={pin}
            allowThemeToggle
            onBeforePinChange={() => saveJoinDraft(name, avatar)}
          />
        </div>
        <form onSubmit={onJoin} className="kahoot-card space-y-4 rounded-3xl p-6">
          <h1 className="text-3xl font-black">Kies je naam</h1>
          <input
            value={name}
            onChange={(event) => {
              const next = event.target.value.slice(0, 16);
              setName(next);
              saveJoinDraft(next, avatar);
            }}
            placeholder="Bijvoorbeeld Sam"
            className="field h-14 w-full rounded-2xl px-4 text-xl font-black outline-none"
          />
          <AvatarPicker
            value={avatar}
            onChange={(next) => {
              setAvatarChoice(next);
              saveJoinDraft(name, next);
            }}
          />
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

  const lockViewport =
    state.phase === "question" ||
    state.phase === "countdown" ||
    state.phase === "bonus" ||
    state.phase === "reveal";
  const selectedAnswerId = state.you?.selectedAnswerId ?? null;

  return (
    <main
      className={`mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-5 ${
        lockViewport ? "game-viewport" : "min-h-full"
      }`}
    >
      <header className="mb-4 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <AnimalAvatar id={state.you?.avatar} className="h-12 w-12" />
          <div>
            <p className="faint text-sm font-bold">{state.you?.name}</p>
            <p className="text-xl font-black">{state.you?.score ?? 0} punten</p>
          </div>
        </div>
        <PlayerMenu
          pin={pin}
          inGame
          onBeforePinChange={leaveCurrentGame}
          onLeaveGame={onLeaveGame}
        />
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

      {state.phase === "bonus" ? <BonusIntro /> : null}

      {state.phase === "countdown" ? (
        <section className="flex flex-1 items-center justify-center">
          <p className="display text-6xl font-black">{countdownPhrase(state.question?.index ?? 0)}</p>
        </section>
      ) : null}

      {state.phase === "question" && state.question ? (
        <section className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold">
                Vraag {state.question.index + 1}/{state.question.total}
              </p>
              {state.question.bonus ? <p className="bonus-badge mt-2">{BONUS_BADGE}</p> : null}
            </div>
            <p className="timer-pill shrink-0 rounded-full px-3 py-1 font-black">{remaining}</p>
          </div>
          <FitText
            as="p"
            text={state.question.question}
            className="mb-3 min-w-0 shrink-0 text-base font-bold leading-snug sm:text-lg"
          />
          {state.you?.canAnswer === false ? (
            <div className="kahoot-card flex min-h-0 flex-1 items-center justify-center rounded-3xl p-8 text-center">
              <div>
                <FitText
                  as="p"
                  text="Deze vraag kun je niet meer beantwoorden"
                  className="text-2xl font-black sm:text-3xl"
                />
                <p className="muted mt-3 text-lg">Wacht op de volgende vraag.</p>
              </div>
            </div>
          ) : (
            <>
              {state.you?.answered ? (
                <p className="mb-3 shrink-0 text-center text-lg font-black">
                  {answeredPhrase(state.question.index)}
                </p>
              ) : null}
              <PlayerAnswerGrid
                answers={state.question.answers}
                selectedAnswerId={selectedAnswerId}
                locked={Boolean(state.you?.answered)}
                onPick={state.you?.answered ? undefined : onAnswer}
              />
            </>
          )}
        </section>
      ) : null}

      {state.phase === "reveal" ? (
        <section className="flex min-h-0 flex-1 flex-col">
          {state.question ? (
            <>
              <FitText
                as="p"
                text={state.question.question}
                className="mb-3 min-w-0 shrink-0 text-base font-bold leading-snug sm:text-lg"
              />
              <p className="mb-3 shrink-0 text-center text-lg font-black">
                {state.you?.answered
                  ? answeredPhrase(state.question.index)
                  : "Je hebt geen antwoord gegeven"}
              </p>
              <PlayerAnswerGrid
                answers={state.question.answers}
                selectedAnswerId={selectedAnswerId}
                locked
              />
              <p className="muted mt-3 shrink-0 text-center text-base font-bold">
                {waitingPhrase(state.question.index)}
              </p>
            </>
          ) : (
            <div className="kahoot-card flex flex-1 flex-col items-center justify-center rounded-3xl p-8 text-center">
              <h1 className="text-4xl font-black">{answeredPhrase(0)}</h1>
              <p className="muted mt-3 text-lg">{waitingPhrase(0)}</p>
            </div>
          )}
        </section>
      ) : null}

      {state.phase === "finished" ? <Confetti /> : null}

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
          {state.phase === "leaderboard" && state.question ? (
            <div className="mb-5">
              <p className="mb-2 font-black">
                {selectedAnswerId ? "Jouw antwoord" : "Je hebt geen antwoord gegeven"}
              </p>
              <PlayerAnswerGrid
                answers={state.question.answers}
                selectedAnswerId={selectedAnswerId}
                locked
                showCorrect
                compact
              />
            </div>
          ) : null}
          <ReactionButtons value={state.you?.reaction} onReact={(value) => void onReact(value)} />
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
          {state.phase === "finished" ? (
            <AwardsList awards={state.awards ?? []} compact />
          ) : null}
          {state.phase === "leaderboard" ? (
            <AnswerExplanation text={state.question?.explanation} />
          ) : null}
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
