export const THEMES = ["kahoot", "seventies"] as const;

export type ThemeId = (typeof THEMES)[number];

export const THEME_KEY = "pubquiz-theme";
export const DEFAULT_THEME: ThemeId = "seventies";

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return value === "kahoot" || value === "seventies";
}

export function parseTheme(value: unknown): ThemeId {
  return typeof value === "string" && isThemeId(value) ? value : DEFAULT_THEME;
}

export function themeLabel(theme: ThemeId) {
  return theme === "seventies" ? "70s" : "Kahoot";
}

export function nextTheme(theme: ThemeId): ThemeId {
  return theme === "seventies" ? "kahoot" : "seventies";
}

export function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  const saved = localStorage.getItem(THEME_KEY);
  return isThemeId(saved) ? saved : DEFAULT_THEME;
}

export function applyTheme(theme: ThemeId) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}
