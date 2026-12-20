"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { MuteButton } from "@/components/MuteButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { unlockAudio } from "@/lib/sounds";

export default function HomePage() {
  const router = useRouter();
  const [pin, setPin] = useState("");

  function onJoin(event: FormEvent) {
    event.preventDefault();
    const clean = pin.replace(/\D/g, "").slice(0, 6);
    if (clean.length === 6) router.push(`/play/${clean}`);
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-1 flex-col px-6 py-8">
      <header className="mb-10 flex items-center justify-between gap-3">
        <p className="display text-3xl font-black tracking-tight">Pubquiz!</p>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <MuteButton />
        </div>
      </header>

      <section className="grid flex-1 items-center gap-8 md:grid-cols-2">
        <div>
          <p className="muted mb-3 text-lg font-bold">Live quizavond</p>
          <h1 className="mb-4 text-5xl font-black leading-tight md:text-6xl">
            Scan. Speel. Win de borrel.
          </h1>
          <p className="muted max-w-md text-lg">
            Zet de quiz op het grote scherm, laat iedereen met de telefoon joinen via QR-code
            en speel meerkeuzevragen in Kahoot- of 70s-stijl.
          </p>
        </div>

        <div className="kahoot-card rounded-3xl p-6">
          <Link
            href="/host"
            onClick={() => unlockAudio()}
            className="btn-primary mb-4 flex h-16 items-center justify-center rounded-2xl text-xl font-black"
          >
            Host een quiz
          </Link>

          <form onSubmit={onJoin} className="space-y-3">
            <label className="faint block text-sm font-bold uppercase tracking-wide">
              Game-pincode
            </label>
            <input
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="123456"
              className="field h-14 w-full rounded-2xl px-4 text-center text-2xl font-black tracking-[0.3em] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const clean = pin.replace(/\D/g, "").slice(0, 6);
                if (clean.length === 6) router.push(`/play/${clean}`);
              }}
              className="btn-go flex h-14 w-full items-center justify-center rounded-2xl text-lg font-black hover:brightness-110"
            >
              Doe mee
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
