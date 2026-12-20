"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type PinSwitcherProps = {
  pin: string;
  startEditing?: boolean;
  notice?: string;
  onBeforeChange?: () => void;
};

function cleanPin(value: string) {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function PinSwitcher({ pin, startEditing = false, notice = "", onBeforeChange }: PinSwitcherProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(startEditing);
  const [value, setValue] = useState(pin);
  const [error, setError] = useState(notice);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setValue(pin);
    setEditing(startEditing);
    setError(notice);
  }, [pin, startEditing, notice]);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  async function applyPin(next: string) {
    if (next.length !== 6 || checking) return;
    if (next === pin) {
      setEditing(false);
      setError("");
      return;
    }

    setChecking(true);
    setError("");
    try {
      const response = await fetch(`/api/games/${next}?role=player`);
      if (!response.ok) {
        throw new Error("Deze pincode bestaat niet");
      }
      onBeforeChange?.();
      router.push(`/play/${next}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pincode controleren mislukt");
    } finally {
      setChecking(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void applyPin(cleanPin(value));
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(pin);
          setError("");
          setEditing(true);
        }}
        className="min-w-0 text-left"
      >
        <span className="faint block text-xs font-bold uppercase tracking-wide">Pincode</span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className="display text-2xl font-black tracking-[0.18em]">{pin}</span>
          <span className="chip-ghost">Wijzig</span>
        </span>
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="min-w-0 flex-1">
      <label className="faint mb-1 block text-xs font-bold uppercase tracking-wide">
        Andere pincode
      </label>
      <div className="flex items-center gap-2">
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
          className="field h-11 w-36 rounded-2xl px-3 text-center text-xl font-black tracking-[0.22em] outline-none"
        />
        <button
          type="button"
          className="chip-ghost"
          onClick={() => {
            setEditing(false);
            setValue(pin);
            setError("");
          }}
        >
          Annuleren
        </button>
      </div>
      <p className="faint mt-1 text-xs font-bold">
        {checking ? "Pincode controleren..." : "Typ de 6 cijfers van het grote scherm"}
      </p>
      {error ? <p className="warn mt-1 text-sm font-bold">{error}</p> : null}
    </form>
  );
}
