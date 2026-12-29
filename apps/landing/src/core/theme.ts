export type ThemeId = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface ThemeOption {
  id: ThemeId;
  label: string;
}

export const THEME_STORAGE_KEY = "siva.theme";

export const THEME_OPTIONS: ThemeOption[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export function readSavedTheme(): ThemeId {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_OPTIONS.some((option) => option.id === value) ? (value as ThemeId) : "dark";
  } catch {
    return "dark";
  }
}

export function saveTheme(id: ThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {}
}

export function resolveTheme(id: ThemeId, prefersDarkFallback = true): ResolvedTheme {
  if (id !== "system") return id;
  if (typeof window === "undefined") return prefersDarkFallback ? "dark" : "light";
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return prefersDarkFallback ? "dark" : "light";
  }
}

export function applyTheme(id: ThemeId): ResolvedTheme {
  const resolved = resolveTheme(id);
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreference = id;
  }
  return resolved;
}

export function watchSystemTheme(onChange: () => void): () => void {
  try {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  } catch {
    return () => {};
  }
}
