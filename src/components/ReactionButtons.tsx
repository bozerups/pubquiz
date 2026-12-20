"use client";

import type { ReactionValue } from "@/lib/types";

export function ReactionButtons({
  value,
  onReact,
}: {
  value?: ReactionValue | null;
  onReact: (value: ReactionValue) => void;
}) {
  return (
    <div className="reaction-bar mb-5 grid grid-cols-2 gap-3">
      <button
        type="button"
        aria-pressed={value === "up"}
        onClick={() => onReact("up")}
        className={`reaction-btn ${value === "up" ? "reaction-btn-active" : ""}`}
      >
        <span aria-hidden="true">👍</span>
        Duim omhoog
      </button>
      <button
        type="button"
        aria-pressed={value === "down"}
        onClick={() => onReact("down")}
        className={`reaction-btn ${value === "down" ? "reaction-btn-active" : ""}`}
      >
        <span aria-hidden="true">👎</span>
        Duim omlaag
      </button>
    </div>
  );
}
