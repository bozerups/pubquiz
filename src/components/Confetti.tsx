"use client";

import { useEffect, useState } from "react";

type Piece = {
  id: number;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  size: number;
  rotate: number;
  color: string;
  round: boolean;
};

const COLORS = [
  "var(--answer-0)",
  "var(--answer-1)",
  "var(--answer-2)",
  "var(--answer-3)",
  "var(--chip-bg)",
  "var(--timer-bg)",
];

function makePieces(): Piece[] {
  return Array.from({ length: 56 }, (_, id) => ({
    id,
    left: Math.random() * 100,
    delay: Math.random() * 1.8,
    duration: 2.8 + Math.random() * 2.4,
    drift: -40 + Math.random() * 80,
    size: 8 + Math.random() * 10,
    rotate: Math.random() * 360,
    color: COLORS[id % COLORS.length],
    round: id % 3 === 0,
  }));
}

export function Confetti() {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPieces(makePieces());
  }, []);

  if (pieces.length === 0) return null;

  return (
    <div className="confetti" aria-hidden>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={`confetti-piece ${piece.round ? "confetti-round" : ""}`}
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.round ? piece.size : piece.size * 0.45,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            ["--confetti-drift" as string]: `${piece.drift}px`,
            ["--confetti-rotate" as string]: `${piece.rotate}deg`,
          }}
        />
      ))}
    </div>
  );
}
