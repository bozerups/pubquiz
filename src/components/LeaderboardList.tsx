"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import type { PublicPlayer } from "@/lib/types";

type LeaderboardListProps = {
  players: PublicPlayer[];
  compact?: boolean;
  youId?: string;
  onKick?: (playerId: string, name: string) => void;
};

function previousScore(player: PublicPlayer) {
  return player.score - player.lastPoints;
}

function rankPlayers(players: PublicPlayer[], usePrevious: boolean) {
  return [...players]
    .sort((a, b) => {
      const scoreA = usePrevious ? previousScore(a) : a.score;
      const scoreB = usePrevious ? previousScore(b) : b.score;
      return scoreB - scoreA || a.name.localeCompare(b.name, "nl");
    })
    .map((player, index) => ({
      ...player,
      rank: index + 1,
      score: usePrevious ? previousScore(player) : player.score,
    }));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function LeaderboardList({ players, compact = false, youId, onKick }: LeaderboardListProps) {
  const previous = useMemo(() => rankPlayers(players, true), [players]);
  const current = useMemo(() => rankPlayers(players, false), [players]);
  const previousRanks = useMemo(
    () => new Map(previous.map((player) => [player.id, player.rank])),
    [previous],
  );
  const [rows, setRows] = useState(previous);
  const [settled, setSettled] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const previousRects = useRef(new Map<string, DOMRect>());
  const yourRank = youId
    ? (settled ? current : previous).find((player) => player.id === youId)?.rank
    : undefined;

  useEffect(() => {
    if (prefersReducedMotion()) {
      setRows(current);
      setSettled(true);
      return;
    }

    setRows(previous);
    setSettled(false);
    const timer = window.setTimeout(() => {
      setRows(current);
      setSettled(true);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [current, previous]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const nextRects = new Map<string, DOMRect>();
    for (const row of list.querySelectorAll<HTMLElement>("[data-player-id]")) {
      const id = row.dataset.playerId;
      if (id) nextRects.set(id, row.getBoundingClientRect());
    }

    if (!prefersReducedMotion()) {
      for (const row of list.querySelectorAll<HTMLElement>("[data-player-id]")) {
        const id = row.dataset.playerId;
        if (!id) continue;
        const before = previousRects.current.get(id);
        const after = nextRects.get(id);
        if (!before || !after) continue;
        const delta = before.top - after.top;
        if (Math.abs(delta) < 1) continue;
        row.style.transition = "none";
        row.style.transform = `translateY(${delta}px)`;
        row.getBoundingClientRect();
        row.style.transition = "transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)";
        row.style.transform = "translateY(0)";
      }
    }

    previousRects.current = nextRects;
  }, [rows]);

  return (
    <div>
      {yourRank ? (
        <p className="mb-6 text-lg font-bold">Jij staat op plek {yourRank}</p>
      ) : null}
      <ol ref={listRef} className={compact ? "space-y-2" : "space-y-3"}>
      {rows.map((player) => {
        const oldRank = previousRanks.get(player.id) ?? player.rank;
        const climbed = settled ? oldRank - player.rank : 0;
        return (
          <li
            key={player.id}
            data-player-id={player.id}
            className={`leaderboard-row flex items-center justify-between bg-white/10 font-black ${
              compact ? "rounded-xl px-3 py-2" : "rounded-2xl px-4 py-3 text-xl"
            }`}
          >
            <span className={`flex items-center ${compact ? "gap-2" : "gap-3"}`}>
              <AnimalAvatar id={player.avatar} className={compact ? "h-9 w-9" : "h-11 w-11"} />
              <span>
                {player.rank}. {player.name}
              </span>
              {climbed > 0 ? <span className="text-[#7CDB5A]">▲ {climbed}</span> : null}
              {climbed < 0 ? <span className="text-[#ff8aa0]">▼ {Math.abs(climbed)}</span> : null}
            </span>
            <span className="flex items-center gap-3">
              {player.score}
              {onKick ? (
                <button
                  type="button"
                  aria-label={`${player.name} kicken`}
                  onClick={() => onKick(player.id, player.name)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e21b3c] text-lg text-white"
                >
                  ×
                </button>
              ) : null}
            </span>
          </li>
        );
      })}
      </ol>
    </div>
  );
}
