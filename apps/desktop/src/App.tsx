import { useCallback, useEffect, useRef, useState } from "react";
import {
  Captions,
  Loader2,
  Minus,
  Radio,
  Settings,
  Square,
  X,
} from "lucide-react";
import { getSessionButtonState, isSessionRunningOrStarting } from "./core/session";
import {
  applyTheme,
  readSavedTheme,
  saveTheme,
  watchSystemTheme,
  type ThemeId,
} from "./core/theme";
import { MicFilled, MicOffFilled, MonitorFilled, MonitorOffFilled } from "./components/FilledIcons";
import { StatusIndicator } from "./components/StatusIndicator";
import { TranscriptPanel } from "./components/TranscriptPanel";
import { VoiceOrb } from "./components/VoiceOrb";
import { SivaIcon } from "./components/SivaIcon";
import {
  getSettings,
  listenSettingsChanged,
  listenThemeChanged,
  openSettingsWindow,
  type SettingsView,
} from "./lib/settingsApi";
import {
  isTauriEnvironment,
  isToggleLiveShortcut,
  listenHostEvents,
  minimizeToTray,
  requestAppQuit,
  resizeWindowHeight,
  startWindowDrag,
} from "./lib/tauriBridge";
import { useVoice } from "./useVoice";

export default function App() {
  const {
    state,
    audioLevel,
    stop,
    toggleLive,
    toggleScreen,
    setScreenEnabled,
    toggleMute,
    clearTranscript,
    pttHeld,
    startTalking,
    stopTalking,
  } = useVoice();
  const [isQuit, setIsQuit] = useState(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [theme, setTheme] = useState<ThemeId>(readSavedTheme);
  const setupNeededRef = useRef(false);
  setupNeededRef.current = setupNeeded;
  const promptedSetupRef = useRef(false);
  const screenInitRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      applyTheme(theme);
      saveTheme(theme);
    };
    sync();
    if (theme !== "system") return;
    return watchSystemTheme(sync);
  }, [theme]);

  const mainRef = useRef<HTMLElement | null>(null);
  const isTauri = isTauriEnvironment();
  const isMac =
    typeof navigator !== "undefined" && /mac/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? "Cmd+Shift+Space" : "Ctrl+Shift+Space";

  const buttonState = getSessionButtonState(state);
  const sessionActive = isSessionRunningOrStarting(state);
  const pttLive = state.isReady && state.talkMode === "ptt";
  const pttLiveRef = useRef(pttLive);
  pttLiveRef.current = pttLive;
  const holdPointerId = useRef<number | null>(null);
  const shortcutHeld = useRef(false);

  const actionsRef = useRef({
    toggleLive,
    toggleScreen,
    setScreenEnabled,
    toggleMute,
    stop,
    startTalking,
    stopTalking,
  });
  useEffect(() => {
    actionsRef.current = {
      toggleLive,
      toggleScreen,
      setScreenEnabled,
      toggleMute,
      stop,
      startTalking,
      stopTalking,
    };
  }, [toggleLive, toggleScreen, setScreenEnabled, toggleMute, stop, startTalking, stopTalking]);

  useEffect(() => {
    const applyThemeFromOtherWindow = (next: ThemeId) => {
      setTheme((prev) => (prev === next ? prev : next));
    };
    const offTheme = listenThemeChanged(applyThemeFromOtherWindow);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "siva.theme") applyThemeFromOtherWindow(readSavedTheme());
    };
    window.addEventListener("storage", onStorage);
    return () => {
      offTheme();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    const applyView = (view: SettingsView) => {
      if (disposed) return;
      setSetupNeeded(!view.configured);
      if (!screenInitRef.current) {
        screenInitRef.current = true;
        actionsRef.current.setScreenEnabled(view.screen === "on");
      }
      if (!view.configured && !promptedSetupRef.current) {
        promptedSetupRef.current = true;
        void openSettingsWindow();
      }
    };
    const load = () => {
      void getSettings()
        .then(applyView)
        .catch(() => {});
    };
    load();
    const offSettings = listenSettingsChanged(applyView);
    window.addEventListener("focus", load);
    return () => {
      disposed = true;
      offSettings();
      window.removeEventListener("focus", load);
    };
  }, []);

  const handleToggleLive = useCallback(() => {
    if (setupNeededRef.current) {
      void openSettingsWindow();
      return;
    }
    actionsRef.current.toggleLive();
  }, []);
  const handleToggleScreen = useCallback(() => actionsRef.current.toggleScreen(), []);
  const handleToggleMute = useCallback(() => actionsRef.current.toggleMute(), []);
  const handleShortcutPress = useCallback(() => {
    if (setupNeededRef.current) {
      void openSettingsWindow();
      return;
    }
    if (pttLiveRef.current) actionsRef.current.startTalking();
    else actionsRef.current.toggleLive();
  }, []);
  const handleShortcutRelease = useCallback(() => {
    if (pttLiveRef.current) actionsRef.current.stopTalking();
  }, []);
  const handleQuit = useCallback(async () => {
    await actionsRef.current.stop();
    const closedByHost = await requestAppQuit();
    if (!closedByHost) {
      setIsQuit(true);
    }
  }, []);

  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("contextmenu", handleContextMenu);
    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  useEffect(() => {
    if (isQuit || isTauri) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isToggleLiveShortcut(event)) return;
      event.preventDefault();
      if (event.repeat || shortcutHeld.current) return;
      shortcutHeld.current = true;
      handleShortcutPress();
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!shortcutHeld.current) return;
      if (
        event.code === "Space" ||
        event.key === " " ||
        !(event.shiftKey && (event.ctrlKey || event.metaKey))
      ) {
        shortcutHeld.current = false;
        handleShortcutRelease();
      }
    };
    const handleBlur = () => {
      if (!shortcutHeld.current) return;
      shortcutHeld.current = false;
      handleShortcutRelease();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [handleShortcutPress, handleShortcutRelease, isQuit, isTauri]);

  useEffect(() => {
    return listenHostEvents(
      handleToggleLive,
      handleShortcutPress,
      handleShortcutRelease,
      () => {
        void handleQuit();
      }
    );
  }, [handleToggleLive, handleShortcutPress, handleShortcutRelease, handleQuit]);

  useEffect(() => {
    if (!pttLive) return;
    const release = () => actionsRef.current.stopTalking();
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [pttLive]);

  const handleToggleTranscript = () => {
    setIsTranscriptOpen((prev) => !prev);
  };

  const handlePttPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!pttLive || state.muted) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    holdPointerId.current = event.pointerId;
    startTalking();
  };

  const handlePttPointerEnd = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (holdPointerId.current === event.pointerId) {
      holdPointerId.current = null;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {}
    }
    stopTalking();
  };

  const handlePttKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!pttLive) return;
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) startTalking();
  };

  const handlePttKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!pttLive) return;
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    stopTalking();
  };

  useEffect(() => {
    if (!isTauri || isQuit) return;
    const element = mainRef.current;
    if (!element) return;

    let frame = 0;
    let lastHeight = 0;

    const syncHeight = () => {
      const next = Math.ceil(element.getBoundingClientRect().height);
      if (next < 1 || next === lastHeight) return;
      lastHeight = next;
      void resizeWindowHeight(next);
    };

    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(syncHeight);
    });

    observer.observe(element);
    syncHeight();

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [isQuit, isTauri]);

  const handleDragMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('button, a, input, select, textarea, [data-no-drag="true"], .no-drag')) {
      return;
    }
    void startWindowDrag();
  };

  if (isQuit) {
    return (
      <main className="relative min-h-screen w-full bg-canvas flex items-center justify-center p-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="siva-aurora-b pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[520px] h-[360px] rounded-full blur-2xl"
        />
        <div className="relative w-[300px] rounded-2xl border border-line/14 gemini-glass px-6 py-6 text-center flex flex-col items-center">
          <SivaIcon size="lg" className="mb-3" />
          <p className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient">
            SIVA
          </p>
          <p className="mt-1.5 text-[12.5px] text-ink-soft">Closed</p>
          <button
            type="button"
            onClick={() => setIsQuit(false)}
            className="mt-4 inline-flex items-center justify-center px-4 py-1.5 min-h-[34px] rounded-lg bg-btn-neutral hover:bg-btn-hover text-[12.5px] font-medium text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 whitespace-nowrap cursor-pointer"
          >
            Reopen
          </button>
        </div>
      </main>
    );
  }

  return (
    <div
      className={`relative w-full flex justify-center overflow-hidden ${
        isTauri
          ? "items-start bg-transparent"
          : "min-h-screen items-center bg-canvas p-4"
      }`}
    >
      {!isTauri && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="siva-aurora-a animate-gemini-aurora absolute top-[24%] left-[28%] w-[440px] h-[440px] rounded-full blur-3xl" />
          <div className="siva-aurora-b animate-gemini-aurora absolute bottom-[22%] right-[26%] w-[460px] h-[420px] rounded-full blur-3xl [animation-delay:-4s]" />
        </div>
      )}

      <main
        ref={mainRef}
        onMouseDown={handleDragMouseDown}
        data-app-state={state.status}
        data-transcript-open={isTranscriptOpen ? "true" : "false"}
        aria-label="SIVA voice companion"
        className={`relative z-10 flex flex-col overflow-hidden gemini-glass border border-line/14 ${
          isTauri
            ? "w-screen rounded-2xl"
            : "w-full max-w-[388px] rounded-[22px]"
        }`}
      >
        <div
          aria-hidden="true"
          className={`h-[1.5px] w-full shrink-0 transition-opacity duration-300 ${
            sessionActive
              ? "opacity-100 bg-gradient-to-r from-accent-1/80 via-accent-3/90 to-accent-2/75"
              : state.status === "Error"
                ? "opacity-100 bg-gradient-to-r from-danger/70 via-danger/95 to-danger/70"
                : "opacity-40 bg-gradient-to-r from-transparent via-ink/30 to-transparent"
          }`}
        />

        <header className="flex flex-col shrink-0">
          <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <SivaIcon size="sm" />
              <h1 className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient whitespace-nowrap shrink-0 select-none">
                SIVA
              </h1>
              <span className="text-ink-4/50 select-none" aria-hidden="true">
                ·
              </span>
              <StatusIndicator
                status={state.status}
                muted={state.muted}
                errorMessage={state.errorMessage}
                inline
                setupNeeded={setupNeeded}
              />
            </div>

            <div className="flex items-center gap-1 shrink-0 no-drag">
              <button
                type="button"
                onClick={() => void minimizeToTray()}
                aria-label="Minimize to tray"
                title="Minimize to tray"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 shrink-0 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleQuit}
                aria-label="Quit SIVA"
                title="Quit"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-danger text-ink hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {state.status === "Error" && state.errorMessage && (
            <p className="px-4 pb-2 text-[12px] leading-snug text-danger-text break-words">
              {state.errorMessage}
            </p>
          )}
        </header>

        <div className="flex flex-col gap-2 px-3.5 pb-3 pt-1 shrink-0 no-drag">
          <div className="flex items-center gap-2">
            <VoiceOrb
              status={state.status}
              muted={state.muted}
              audioLevel={audioLevel}
              compact
            />

            {pttLive ? (
              <>
                <button
                  type="button"
                  disabled={state.muted}
                  onPointerDown={handlePttPointerDown}
                  onPointerUp={handlePttPointerEnd}
                  onPointerCancel={handlePttPointerEnd}
                  onLostPointerCapture={handlePttPointerEnd}
                  onKeyDown={handlePttKeyDown}
                  onKeyUp={handlePttKeyUp}
                  aria-pressed={pttHeld}
                  aria-label={pttHeld ? "Talking" : "Hold to talk"}
                  title={state.muted ? "Unmute to talk" : `Hold to talk (hold ${shortcutLabel})`}
                  className={`flex-1 min-h-[40px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold tracking-[0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 select-none touch-none ${
                    pttHeld
                      ? "bg-accent-2 text-white focus-visible:outline-accent-2"
                      : "bg-accent-3 hover:bg-accent-3/90 active:bg-accent-2 text-white active:scale-[0.985] focus-visible:outline-accent-3"
                  }`}
                >
                  <MicFilled className="w-3.5 h-3.5 shrink-0" />
                  <span>{pttHeld ? "Talking…" : "Hold to talk"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleLive}
                  aria-label="Stop voice session"
                  title="Stop"
                  className="w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center bg-danger hover:bg-danger/90 text-white transition-all duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleToggleLive}
                disabled={buttonState.disabled}
                title={
                  buttonState.label === "Live"
                    ? `Start Live (${shortcutLabel})`
                    : buttonState.label === "Stop"
                      ? `Stop (${shortcutLabel})`
                      : "Starting session"
                }
                aria-label={
                  buttonState.label === "Live"
                    ? "Start live voice session"
                    : buttonState.label === "Stop"
                      ? "Stop voice session"
                      : "Starting voice session"
                }
                className={`flex-1 min-h-[40px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold tracking-[0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                  buttonState.label === "Starting"
                    ? "bg-accent-2 text-white"
                    : buttonState.label === "Stop"
                      ? "bg-danger hover:bg-danger/90 text-white focus-visible:outline-danger"
                      : "gemini-cta text-cta-ink active:scale-[0.985] focus-visible:outline-accent-2"
                }`}
              >
                {buttonState.label === "Starting" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-siva-spin shrink-0" aria-hidden="true" />
                ) : buttonState.label === "Stop" ? (
                  <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                ) : (
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{buttonState.label}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleScreen}
              aria-pressed={state.screenEnabled}
              aria-label={state.screenEnabled ? "Turn screen off" : "Turn screen on"}
              title={state.screenEnabled ? "Screen on" : "Screen off"}
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 shrink-0 cursor-pointer ${
                state.screenEnabled
                  ? "bg-accent-1 hover:bg-accent-1/90 text-white"
                  : "bg-btn-neutral hover:bg-btn-hover text-ink"
              }`}
            >
              {state.screenEnabled ? (
                <MonitorFilled className="w-4 h-4" />
              ) : (
                <MonitorOffFilled className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={state.muted}
              aria-label={state.muted ? "Unmute microphone" : "Mute microphone"}
              title={state.muted ? "Muted — click to unmute" : "Mute"}
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal shrink-0 cursor-pointer ${
                state.muted
                  ? "bg-signal hover:bg-signal/90 text-white"
                  : "bg-btn-neutral hover:bg-btn-hover text-ink"
              }`}
            >
              {state.muted ? (
                <MicOffFilled className="w-4 h-4" />
              ) : (
                <MicFilled className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-start gap-2">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleToggleTranscript}
                aria-expanded={isTranscriptOpen}
                aria-controls="siva-transcript-region"
                aria-label={isTranscriptOpen ? "Hide transcript" : "Show transcript"}
                title={isTranscriptOpen ? "Hide transcript" : "Show transcript"}
                className={`relative w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 shrink-0 cursor-pointer ${
                  isTranscriptOpen
                    ? "bg-accent-1 text-white"
                    : "bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong"
                }`}
              >
                <Captions className="w-3.5 h-3.5" aria-hidden="true" />
                {!isTranscriptOpen && state.transcripts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-accent-1 text-white text-[9px] font-semibold leading-none inline-flex items-center justify-center tabular-nums">
                    {state.transcripts.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void openSettingsWindow()}
                aria-label="Open settings"
                title={setupNeeded ? "Setup needed - open settings" : "Settings"}
                className="relative w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2 shrink-0 cursor-pointer bg-btn-neutral hover:bg-btn-hover text-ink hover:text-ink-strong"
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                {setupNeeded && (
                  <span
                    className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-signal"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
            isTranscriptOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
          aria-hidden={!isTranscriptOpen}
        >
          <div className="overflow-hidden min-h-0 flex flex-col">
            <TranscriptPanel
              transcripts={state.transcripts}
              isSessionActive={sessionActive}
              onClear={clearTranscript}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
