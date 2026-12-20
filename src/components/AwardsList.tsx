"use client";

import { AnimalAvatar } from "@/components/AnimalAvatar";
import type { PublicAward } from "@/lib/types";

export function AwardsList({
  awards,
  compact = false,
}: {
  awards: PublicAward[];
  compact?: boolean;
}) {
  if (awards.length === 0) return null;

  return (
    <section className={compact ? "mb-5" : "mb-8"} aria-label="Awards">
      <h3 className={`display font-black ${compact ? "mb-3 text-2xl" : "mb-4 text-3xl"}`}>Awards</h3>
      <ul className={compact ? "space-y-2" : "grid gap-3 md:grid-cols-2"}>
        {awards.map((award) => (
          <li
            key={award.id}
            className={`award-card ${compact ? "rounded-xl px-3 py-3" : "rounded-2xl px-4 py-4"}`}
          >
            <p className="faint text-xs font-black uppercase tracking-wide">{award.title}</p>
            <p className={`mt-1 font-black ${compact ? "text-base" : "text-lg"}`}>{award.line}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex -space-x-2">
                {award.winners.map((winner) => (
                  <AnimalAvatar
                    key={winner.id}
                    id={winner.avatar}
                    className={compact ? "h-8 w-8" : "h-10 w-10"}
                  />
                ))}
              </span>
              <p className="muted text-sm font-bold">{award.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
