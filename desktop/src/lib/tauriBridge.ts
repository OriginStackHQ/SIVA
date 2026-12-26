import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

interface TauriInternals {
  invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__?.invoke);
}

export async function startWindowDrag(): Promise<void> {
  if (!isTauriEnvironment()) return;
  try {
    await getCurrentWindow().startDragging();
  } catch {}
}

export async function resizeWindowHeight(height: number): Promise<void> {
  if (!isTauriEnvironment()) return;
  try {
    await invoke("set_window_height", { height });
  } catch {}
}

export async function minimizeToTray(): Promise<void> {
  if (!isTauriEnvironment()) return;
  try {
    await invoke("minimize_to_tray");
  } catch {}
}

export async function requestAppQuit(): Promise<boolean> {
  if (!isTauriEnvironment()) return false;
  try {
    await invoke("quit");
    return true;
  } catch {
    return false;
  }
}

export function isToggleLiveShortcut(event: KeyboardEvent): boolean {
  const isSpace = event.code === "Space" || event.key === " ";
  return isSpace && event.shiftKey && (event.ctrlKey || event.metaKey) && !event.altKey;
}

export function listenHostEvents(
  onToggle: () => void,
  onShortcutDown: () => void,
  onShortcutUp: () => void,
  onQuit: () => void
): () => void {
  const handleToggle = () => onToggle();
  const handleShortcutDown = () => onShortcutDown();
  const handleShortcutUp = () => onShortcutUp();
  const handleQuit = () => onQuit();

  window.addEventListener("siva:toggle-live", handleToggle);
  window.addEventListener("siva:shortcut-down", handleShortcutDown);
  window.addEventListener("siva:shortcut-up", handleShortcutUp);
  window.addEventListener("siva:quit", handleQuit);

  let disposed = false;
  const unlisteners: UnlistenFn[] = [];

  const bind = (event: string, handler: () => void) => {
    if (!isTauriEnvironment()) return;
    void listen(event, handler)
      .then((unlisten) => {
        if (disposed) unlisten();
        else unlisteners.push(unlisten);
      })
      .catch(() => {});
  };

  bind("toggle-live", handleToggle);
  bind("shortcut-down", handleShortcutDown);
  bind("shortcut-up", handleShortcutUp);
  bind("quit", handleQuit);

  return () => {
    disposed = true;
    unlisteners.forEach((unlisten) => unlisten());
    window.removeEventListener("siva:toggle-live", handleToggle);
    window.removeEventListener("siva:shortcut-down", handleShortcutDown);
    window.removeEventListener("siva:shortcut-up", handleShortcutUp);
    window.removeEventListener("siva:quit", handleQuit);
  };
}
