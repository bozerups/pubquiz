"use client";

import { FitText } from "@/components/FitText";
import { BONUS_INTRO_LINE, BONUS_INTRO_TITLE } from "@/lib/phrases";

export function BonusIntro({
  remaining,
  large = false,
}: {
  remaining?: number;
  large?: boolean;
}) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-2 text-center">
      <p className="bonus-kicker mb-3 font-black uppercase tracking-wide">Laatste loodjes</p>
      <h2 className={`display max-w-full font-black leading-none ${large ? "text-8xl" : "text-5xl"}`}>
        {BONUS_INTRO_TITLE}
      </h2>
      <FitText
        as="p"
        text={BONUS_INTRO_LINE}
        className={`muted mt-4 max-w-xl font-bold ${large ? "text-2xl" : "text-lg"}`}
      />
      {remaining ? (
        <p className="timer-pill mt-6 rounded-full px-4 py-1 text-2xl font-black">{remaining}</p>
      ) : null}
    </section>
  );
}
