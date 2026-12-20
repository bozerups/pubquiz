"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function PlayIndexPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const clean = pin.replace(/\D/g, "").slice(0, 6);
    if (clean.length === 6) router.push(`/play/${clean}`);
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-4xl font-black">Doe mee</h1>
        <ThemeToggle />
      </div>
      <form onSubmit={onSubmit} className="kahoot-card space-y-4 rounded-3xl p-6">
        <input
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="Pincode"
          className="field h-14 w-full rounded-2xl px-4 text-center text-2xl font-black tracking-[0.3em] outline-none"
        />
        <button className="btn-go h-14 w-full rounded-2xl text-lg font-black">Verder</button>
      </form>
    </main>
  );
}
