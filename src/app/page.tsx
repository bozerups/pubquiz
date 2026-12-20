"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { MuteButton } from "@/components/MuteButton";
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
      <header className="mb-10 flex items-center justify-between">
        <p className="text-3xl font-black tracking-tight">Pubquiz!</p>
        <MuteButton />
      </header>

      <section className="grid flex-1 items-center gap-8 md:grid-cols-2">
        <div>
          <p className="mb-3 text-lg font-bold text-white/80">Live quizavond</p>
          <h1 className="mb-4 text-5xl font-black leading-tight md:text-6xl">
            Scan. Speel. Win de borrel.
          </h1>
          <p className="max-w-md text-lg text-white/85">
            Zet de quiz op het grote scherm, laat iedereen met de telefoon joinen via QR-code
            en speel meerkeuzevragen in Kahoot-stijl.
          </p>
        </div>

        <div className="kahoot-card rounded-3xl p-6">
          <Link
            href="/host"
            onClick={() => unlockAudio()}
            className="mb-4 flex h-16 items-center justify-center rounded-2xl bg-white text-xl font-black text-[#46178f] hover:bg-white/90"
          >
            Host een quiz
          </Link>

          <form onSubmit={onJoin} className="space-y-3">
            <label className="block text-sm font-bold uppercase tracking-wide text-white/70">
              Game-pincode
            </label>
            <input
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="123456"
              className="h-14 w-full rounded-2xl border-0 bg-white px-4 text-center text-2xl font-black tracking-[0.3em] text-[#46178f] outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const clean = pin.replace(/\D/g, "").slice(0, 6);
                if (clean.length === 6) router.push(`/play/${clean}`);
              }}
              className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#26890c] text-lg font-black hover:brightness-110"
            >
              Doe mee
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
