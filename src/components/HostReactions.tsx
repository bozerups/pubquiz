"use client";

import { useEffect, useRef, useState } from "react";
import { AnimalAvatar } from "@/components/AnimalAvatar";
import type { PublicReaction } from "@/lib/types";

const FLOAT_MS = 2400;

export function HostReactions({ reactions }: { reactions?: PublicReaction[] }) {
  const seen = useRef(new Set<string>());
  const primed = useRef(false);
  const timers = useRef<number[]>([]);
  const [bursts, setBursts] = useState<PublicReaction[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const list = reactions ?? [];
    if (!primed.current) {
      for (const reaction of list) seen.current.add(reaction.id);
      primed.current = true;
      return;
    }

    const fresh = list.filter((reaction) => !seen.current.has(reaction.id));
    if (fresh.length === 0) return;
    for (const reaction of fresh) seen.current.add(reaction.id);
    setBursts((current) => [...current, ...fresh]);

    const timer = window.setTimeout(() => {
      const gone = new Set(fresh.map((reaction) => reaction.id));
      setBursts((current) => current.filter((reaction) => !gone.has(reaction.id)));
    }, FLOAT_MS);
    timers.current.push(timer);
  }, [reactions]);

  if (bursts.length === 0) return null;

  return (
    <div className="host-reactions" aria-hidden="true">
      {bursts.map((reaction, index) => (
        <div
          key={reaction.id}
          className={`host-reaction ${reaction.value === "up" ? "host-reaction-up" : "host-reaction-down"}`}
          style={{ ["--reaction-shift" as string]: `${(index % 4) * 10}px` }}
        >
          <AnimalAvatar id={reaction.avatar} className="h-9 w-9" />
          <span className="host-reaction-thumb">{reaction.value === "up" ? "👍" : "👎"}</span>
        </div>
      ))}
    </div>
  );
}
