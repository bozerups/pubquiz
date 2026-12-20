"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";
import { isMuted, setMuted, unlockAudio } from "@/lib/sounds";
import { nextTheme, themeLabel } from "@/lib/theme";

type PlayerMenuProps = {
  pin: string;
  inGame?: boolean;
  allowThemeToggle?: boolean;
  onBeforePinChange?: () => void | Promise<void>;
  onLeaveGame?: () => void | Promise<void>;
};

function cleanPin(value: string) {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function PlayerMenu({
  pin,
  inGame = false,
  allowThemeToggle = false,
  onBeforePinChange,
  onLeaveGame,
}: PlayerMenuProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [switchingPin, setSwitchingPin] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [menuPin, setMenuPin] = useState(pin);

  if (pin !== menuPin) {
    setMenuPin(pin);
    setOpen(false);
    setSwitchingPin(false);
    setValue("");
    setError("");
    setChecking(false);
    setLeaving(false);
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setMutedState(isMuted());
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setSwitchingPin(false);
        setError("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!switchingPin) return;
    inputRef.current?.focus();
  }, [switchingPin]);

  async function applyPin(next: string) {
    if (next.length !== 6 || checking) return;
    if (next === pin) {
      setSwitchingPin(false);
      setError("");
      setOpen(false);
      return;
    }

    setChecking(true);
    setError("");
    try {
      const response = await fetch(`/api/games/${next}?role=player`);
      if (!response.ok) {
        throw new Error("Deze pincode bestaat niet");
      }
      await onBeforePinChange?.();
      setOpen(false);
      setSwitchingPin(false);
      router.push(`/play/${next}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pincode controleren mislukt");
    } finally {
      setChecking(false);
    }
  }

  function startPinSwitch() {
    if (inGame) {
      const confirmed = window.confirm(
        "Pincode wisselen? Je verlaat deze quiz. Je naam en dier blijven bewaard.",
      );
      if (!confirmed) return;
    }
    setValue("");
    setError("");
    setSwitchingPin(true);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void applyPin(cleanPin(value));
  }

  async function leaveGameFromMenu() {
    if (!onLeaveGame || leaving) return;
    const confirmed = window.confirm("Spel verlaten? Je naam en dier blijven bewaard.");
    if (!confirmed) return;
    setLeaving(true);
    setOpen(false);
    try {
      await onLeaveGame();
    } finally {
      setLeaving(false);
    }
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          setSwitchingPin(false);
          setError("");
        }}
        className="menu-btn flex h-11 w-11 items-center justify-center rounded-full"
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-5 rounded-full" />
          <span className="block h-0.5 w-5 rounded-full" />
          <span className="block h-0.5 w-5 rounded-full" />
        </span>
      </button>

      {open ? (
        <div className="menu-panel absolute right-0 z-20 mt-2 w-72 rounded-2xl p-2 shadow-xl">
          <p className="px-3 py-2 text-sm font-black uppercase tracking-wide">Menu</p>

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

          {allowThemeToggle ? (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={() => setTheme(nextTheme(theme))}
            >
              Stijl: {themeLabel(nextTheme(theme))}
            </button>
          ) : null}

          {switchingPin ? (
            <form onSubmit={onSubmit} className="px-3 py-2">
              <label className="faint mb-1 block text-xs font-bold uppercase tracking-wide">
                Andere pincode
              </label>
              <input
                ref={inputRef}
                value={value}
                onChange={(event) => {
                  const next = cleanPin(event.target.value);
                  setValue(next);
                  setError("");
                  if (next.length === 6) void applyPin(next);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                className="field h-11 w-full rounded-2xl px-3 text-center text-xl font-black tracking-[0.22em] outline-none"
              />
              <p className="faint mt-1 text-xs font-bold">
                {checking ? "Pincode controleren..." : "Typ de 6 cijfers van het grote scherm"}
              </p>
              {error ? <p className="warn mt-1 text-sm font-bold">{error}</p> : null}
              <button
                type="button"
                className="chip-ghost mt-2"
                onClick={() => {
                  setSwitchingPin(false);
                  setError("");
                }}
              >
                Annuleren
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={startPinSwitch}
            >
              Pincode wisselen
            </button>
          )}

          {inGame && onLeaveGame && !switchingPin ? (
            <button
              type="button"
              className="menu-item flex w-full rounded-xl px-3 py-3 text-left font-black"
              onClick={() => void leaveGameFromMenu()}
              disabled={leaving}
            >
              {leaving ? "Bezig..." : "Spel verlaten"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
