"use client";

import { FitText } from "@/components/FitText";

export function AnswerExplanation({ text }: { text?: string }) {
  if (!text) return null;

  return (
    <aside className="explanation-note mb-5 rounded-2xl px-4 py-3 text-left">
      <p className="text-sm font-black uppercase tracking-wide">Toelichting</p>
      <FitText as="p" text={text} className="mt-1 text-lg font-bold leading-snug" />
    </aside>
  );
}
