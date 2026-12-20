"use client";

import { useState } from "react";
import { isMuted, setMuted, unlockAudio } from "@/lib/sounds";

export function MuteButton() {
  const [muted, setMutedState] = useState(false);

  return (
    <button
      type="button"
      className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold text-white hover:bg-white/25"
      onClick={async () => {
        await unlockAudio();
        const next = !isMuted();
        setMuted(next);
        setMutedState(next);
      }}
    >
      {muted ? "Geluid uit" : "Geluid aan"}
    </button>
  );
}
