"use client";

import { useState } from "react";
import { isMuted, setMuted, unlockAudio } from "@/lib/sounds";

export function MuteButton() {
  const [muted, setMutedState] = useState(false);

  return (
    <button
      type="button"
      className="chip-ghost"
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
