"use client";

import { useTheme } from "@/components/ThemeProvider";

function Daisy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={deg}
          cx="40"
          cy="18"
          rx="11"
          ry="17"
          fill="#fff6e4"
          stroke="#3d1f12"
          strokeWidth="2.4"
          transform={`rotate(${deg} 40 40)`}
        />
      ))}
      <circle cx="40" cy="40" r="13.5" fill="#f0b429" stroke="#3d1f12" strokeWidth="2.4" />
      <circle cx="35.2" cy="37.6" r="1.7" fill="#3d1f12" />
      <circle cx="44.8" cy="37.6" r="1.7" fill="#3d1f12" />
      <path d="M34.5 44.2c2.8 3.4 8.2 3.4 11 0" fill="none" stroke="#3d1f12" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ThemeDecor() {
  const { theme } = useTheme();
  if (theme !== "seventies") return null;

  return (
    <div className="theme-decor" aria-hidden>
      <svg className="theme-waves" viewBox="0 0 280 900" preserveAspectRatio="none">
        <path d="M0 0h92c28 70 18 140-8 210s-18 150 10 220-8 150-22 230 8 160 28 240H0Z" fill="#0f5c56" />
        <path d="M70 0h54c30 78 16 150-10 220s-16 148 12 220-10 148-24 228 10 158 30 232H78c-22-78-10-156 16-230s18-150-10-222-16-148 10-220S100 78 70 0Z" fill="#1f8a84" />
        <path d="M118 0h48c28 74 18 148-8 218s-18 150 10 220-8 150-22 230 8 158 26 232h-46c-20-76-8-154 16-228s18-150-10-222-16-148 10-220S146 74 118 0Z" fill="#e23b1a" />
        <path d="M160 0h42c26 72 16 146-8 216s-16 148 10 218-8 148-20 228 8 156 24 238h-40c-18-78-8-154 14-228s16-148-10-220-16-146 8-218S186 72 160 0Z" fill="#f08a1a" />
        <path d="M196 0h36c24 70 14 144-8 214s-14 146 8 216-6 146-18 226 6 154 22 244h-34c-16-82-6-154 12-226s16-146-8-218-14-146 8-216S220 70 196 0Z" fill="#f0b429" />
      </svg>
      <Daisy className="theme-daisy theme-daisy-a" />
      <Daisy className="theme-daisy theme-daisy-b" />
      <Daisy className="theme-daisy theme-daisy-c" />
      <Daisy className="theme-daisy theme-daisy-d" />
    </div>
  );
}
