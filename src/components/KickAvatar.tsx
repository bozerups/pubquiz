"use client";

import { useState } from "react";
import { AnimalAvatar } from "@/components/AnimalAvatar";

export type AvatarResult = "correct" | "wrong";

type KickAvatarProps = {
  avatar?: string | null;
  name: string;
  className?: string;
  result?: AvatarResult | null;
  onKick: () => void;
};

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden>
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v9h-2V9Zm4 0h2v9h-2V9ZM7 9h2v9H7V9Zm-1 12h12l1-12H5l1 12Z" />
    </svg>
  );
}

export function KickAvatar({
  avatar,
  name,
  className = "h-10 w-10",
  result = null,
  onKick,
}: KickAvatarProps) {
  const [hot, setHot] = useState(false);
  const showResult = !hot && (result === "correct" || result === "wrong");
  const resultLabel =
    result === "correct" ? "antwoord juist" : result === "wrong" ? "antwoord onjuist" : null;

  return (
    <button
      type="button"
      aria-label={resultLabel ? `${name} kicken, ${resultLabel}` : `${name} kicken`}
      onClick={onKick}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${className} ${
        showResult ? (result === "correct" ? "avatar-result-ok" : "avatar-result-bad") : ""
      }`}
    >
      {hot ? (
        <span className="bad-fill flex h-full w-full items-center justify-center rounded-full">
          <TrashIcon />
        </span>
      ) : (
        <>
          <AnimalAvatar id={avatar} className={className} />
          {showResult ? (
            <span
              className={`avatar-result-badge ${result === "correct" ? "ok-fill" : "bad-fill"}`}
              aria-hidden
            >
              {result === "correct" ? "✓" : "✕"}
            </span>
          ) : null}
        </>
      )}
    </button>
  );
}
