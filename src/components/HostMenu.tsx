"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { isMusicMuted, loadMusicPreference, setMusicMuted, startLoungeMusic } from "@/lib/music";
import { isMuted, setMuted, unlockAudio } from "@/lib/sounds";
import { nextTheme, themeLabel } from "@/lib/theme";

type HostMenuProps = {
  autoAdvance?: boolean;
  canToggleAutoAdvance?: boolean;
  onToggleAutoAdvance?: (enabled: boolean) => void;
  onToggleTheme?: () => void;
  onRestartGame?: () => void;
  onNewLobby?: () => void;
};

export function HostMenu({
  autoAdvance = false,
  canToggleAutoAdvance = false,
  onToggleAutoAdvance,
  onToggleTheme,
  onRestartGame,
  onNewLobby,
}: HostMenuProps) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [musicMuted, setMusicMutedState] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setMutedState(isMuted());
      setMusicMutedState(loadMusicPreference());
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="menu-btn flex h-11 w-11 items-center justify-center rounded-full"
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-5 rounded-full" />
          <span className="block h-0.5 w-5 rounded-full" />
          <span className="block h-0.5 w-5 rounded-full" />
        </span>
      </button>

      {open ? (
        <div className="menu-panel absolute right-0 z-20 mt-2 w-64 rounded-2xl p-2 shadow-xl">
          <button
            type="button"
            className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
            onClick={async () => {
              await unlockAudio();
              const next = !isMuted();
              setMuted(next);
              setMutedState(next);
            }}
          >
            {muted ? "Geluid aanzetten" : "Geluid uitzetten"}
          </button>

          <button
            type="button"
            className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
            onClick={async () => {
              await unlockAudio();
              const next = !isMusicMuted();
              setMusicMuted(next);
              setMusicMutedState(next);
              if (!next) await startLoungeMusic();
            }}
          >
            {musicMuted ? "Muziek aanzetten" : "Muziek uitzetten"}
          </button>

          <button
            type="button"
            className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
            onClick={() => {
              if (onToggleTheme) onToggleTheme();
              else setTheme(nextTheme(theme));
            }}
          >
            Stijl: {themeLabel(nextTheme(theme))}
          </button>

          {canToggleAutoAdvance ? (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={() => onToggleAutoAdvance?.(!autoAdvance)}
            >
              {autoAdvance ? "Automatisch doorgaan uit" : "Automatisch doorgaan aan"}
            </button>
          ) : null}

          {onRestartGame ? (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={() => {
                setOpen(false);
                onRestartGame();
              }}
            >
              Spel opnieuw opstarten
            </button>
          ) : null}

          {onNewLobby ? (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={() => {
                setOpen(false);
                onNewLobby();
              }}
            >
              Nieuwe lobby
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
