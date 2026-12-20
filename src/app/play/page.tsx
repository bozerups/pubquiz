"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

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
      <h1 className="mb-6 text-center text-4xl font-black">Doe mee</h1>
      <form onSubmit={onSubmit} className="kahoot-card space-y-4 rounded-3xl p-6">
        <input
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="Pincode"
          className="h-14 w-full rounded-2xl bg-white px-4 text-center text-2xl font-black tracking-[0.3em] text-[#46178f] outline-none"
        />
        <button className="h-14 w-full rounded-2xl bg-[#26890c] text-lg font-black">Verder</button>
      </form>
    </main>
  );
}
