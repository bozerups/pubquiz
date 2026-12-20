"use client";

import { useTheme } from "@/components/ThemeProvider";

export function ThemeDecor() {
  const { theme } = useTheme();
  if (theme !== "seventies") return null;

  return (
    <div className="theme-decor" aria-hidden>
      <span className="theme-blob theme-blob-tl-back" />
      <span className="theme-blob theme-blob-tl" />
      <span className="theme-blob theme-blob-tr" />
      <span className="theme-blob theme-blob-bl" />
      <span className="theme-blob theme-blob-br-back" />
      <span className="theme-blob theme-blob-br" />
      <svg className="theme-lines theme-lines-tl" viewBox="0 0 180 140">
        <path d="M18 28c42 4 78 24 96 58" />
        <path d="M8 52c46 6 84 28 100 64" />
      </svg>
      <svg className="theme-lines theme-lines-br" viewBox="0 0 180 140">
        <path d="M162 112c-42-4-78-24-96-58" />
        <path d="M172 88c-46-6-84-28-100-64" />
      </svg>
      <div className="theme-grain" />
    </div>
  );
}
