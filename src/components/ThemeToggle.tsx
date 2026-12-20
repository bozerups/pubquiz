"use client";

import { useTheme } from "@/components/ThemeProvider";
import { nextTheme, themeLabel } from "@/lib/theme";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const upcoming = nextTheme(theme);

  return (
    <button
      type="button"
      className="chip-ghost"
      onClick={() => setTheme(upcoming)}
    >
      Stijl: {themeLabel(theme)}
    </button>
  );
}
