import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Power,
  Radio,
  Settings,
  Square,
} from "lucide-react";
import { getSessionButtonState, isSessionRunningOrStarting } from "./core/session";
import { SettingsPanel } from "./components/SettingsPanel";
import { StatusIndicator } from "./components/StatusIndicator";
import { TranscriptPanel } from "./components/TranscriptPanel";
import { VoiceOrb } from "./components/VoiceOrb";
import { SivaIcon } from "./components/SivaIcon";
import {
  isTauriEnvironment,
  isToggleLiveShortcut,
  listenHostEvents,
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
    toggleMute,
    clearTranscript,
    mics,
    micId,
    selectMic,
    speakers,
    speakerId,
    selectSpeaker,
    speakerSelectionSupported,
    refreshDevices,
    talkMode,
    selectTalkMode,
    pttHeld,
    startTalking,
    stopTalking,
  } = useVoice();
  const [isQuit, setIsQuit] = useState(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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
    toggleMute,
    stop,
    startTalking,
    stopTalking,
  });
  useEffect(() => {
    actionsRef.current = {
      toggleLive,
      toggleScreen,
      toggleMute,
      stop,
      startTalking,
      stopTalking,
    };
  }, [toggleLive, toggleScreen, toggleMute, stop, startTalking, stopTalking]);

  const handleToggleLive = useCallback(() => actionsRef.current.toggleLive(), []);
  const handleToggleScreen = useCallback(() => actionsRef.current.toggleScreen(), []);
  const handleToggleMute = useCallback(() => actionsRef.current.toggleMute(), []);
  const handleShortcutPress = useCallback(() => {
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

  useEffect(() => {
    if (sessionActive) setIsSettingsOpen(false);
  }, [sessionActive]);

  useEffect(() => {
    if (!isSettingsOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSettingsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSettingsOpen]);

  const handleToggleTranscript = () => {
    const next = !isTranscriptOpen;
    setIsTranscriptOpen(next);
    if (next) setIsSettingsOpen(false);
  };

  const handleToggleSettings = () => {
    const next = !isSettingsOpen;
    setIsSettingsOpen(next);
    if (next) {
      setIsTranscriptOpen(false);
      void refreshDevices(true);
    }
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
      <main className="relative min-h-screen w-full bg-[#060811] flex items-center justify-center p-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[520px] h-[360px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.07)_0%,rgba(255,255,255,0.03)_45%,transparent_72%)] blur-2xl"
        />
        <div className="relative w-[300px] rounded-2xl border border-white/[0.14] gemini-glass px-6 py-6 text-center flex flex-col items-center">
          <SivaIcon size="lg" className="mb-3" />
          <p className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient">
            SIVA
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#9AA8C5]">Closed</p>
          <button
            type="button"
            onClick={() => setIsQuit(false)}
            className="mt-4 inline-flex items-center justify-center px-4 py-1.5 min-h-[34px] rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-[12.5px] font-medium text-[#F4F6FC] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] whitespace-nowrap cursor-pointer"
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
          : "min-h-screen items-center bg-[#060811] p-4"
      }`}
    >
      {!isTauri && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="animate-gemini-aurora absolute top-[24%] left-[28%] w-[440px] h-[440px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,transparent_70%)] blur-3xl" />
          <div className="animate-gemini-aurora absolute bottom-[22%] right-[26%] w-[460px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0.025)_45%,transparent_72%)] blur-3xl [animation-delay:-4s]" />
        </div>
      )}

      <main
        ref={mainRef}
        onMouseDown={handleDragMouseDown}
        data-app-state={state.status}
        data-transcript-open={isTranscriptOpen ? "true" : "false"}
        aria-label="SIVA voice companion"
        className={`relative z-10 flex flex-col overflow-hidden gemini-glass border border-white/[0.14] ${
          isTauri
            ? "w-screen rounded-2xl"
            : "w-full max-w-[388px] rounded-[22px]"
        }`}
      >
        <div
          aria-hidden="true"
          className={`h-[1.5px] w-full shrink-0 transition-opacity duration-300 ${
            sessionActive
              ? "opacity-100 bg-gradient-to-r from-[#4285F4]/80 via-[#9B72CB]/90 to-[#D96570]/75"
              : state.status === "Error"
                ? "opacity-100 bg-gradient-to-r from-[#F26D7D]/70 via-[#F26D7D]/95 to-[#F26D7D]/70"
                : "opacity-40 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          }`}
        />

        <header className="flex flex-col shrink-0">
          <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <SivaIcon size="sm" />
              <h1 className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient whitespace-nowrap shrink-0 select-none">
                SIVA
              </h1>
              <span className="text-white/20 select-none" aria-hidden="true">
                ·
              </span>
              <StatusIndicator
                status={state.status}
                muted={state.muted}
                errorMessage={state.errorMessage}
                inline
              />
            </div>

            <div className="flex items-center gap-1 shrink-0 no-drag">
              <button
                type="button"
                onClick={handleToggleTranscript}
                aria-expanded={isTranscriptOpen}
                aria-controls="siva-transcript-region"
                aria-label={isTranscriptOpen ? "Hide transcript" : "Show transcript"}
                title={isTranscriptOpen ? "Hide transcript" : "Show transcript"}
                className={`h-7 px-2 rounded-lg inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] whitespace-nowrap cursor-pointer ${
                  isTranscriptOpen
                    ? "bg-white/[0.11] text-[#E8F0FE]"
                    : "text-[#9AA8C5] hover:text-[#F4F6FC] hover:bg-white/[0.08]"
                }`}
              >
                <span>Transcript</span>
                {!isTranscriptOpen && state.transcripts.length > 0 && (
                  <span className="font-mono text-[10.5px] text-[#8AB4F8] tabular-nums">
                    {state.transcripts.length}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    isTranscriptOpen ? "rotate-180" : "rotate-0"
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={handleToggleSettings}
                aria-expanded={isSettingsOpen}
                aria-controls="siva-settings-region"
                aria-label={isSettingsOpen ? "Hide settings" : "Show settings"}
                title="Settings"
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] shrink-0 cursor-pointer ${
                  isSettingsOpen
                    ? "bg-white/[0.11] text-[#E8F0FE]"
                    : "text-[#9AA8C5] hover:text-[#F4F6FC] hover:bg-white/[0.08]"
                }`}
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleQuit}
                aria-label="Quit SIVA"
                title="Quit"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#8492AF] hover:text-[#FFC2C9] hover:bg-[#F26D7D]/15 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F26D7D] shrink-0 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {state.status === "Error" && state.errorMessage && (
            <p className="px-4 pb-2 text-[12px] leading-snug text-[#FFC2C9] break-words">
              {state.errorMessage}
            </p>
          )}
        </header>

        <div className="flex flex-col gap-2 px-3.5 pb-3 pt-1 shrink-0 no-drag">
          <div className="flex items-center gap-2">
            <VoiceOrb status={state.status} muted={state.muted} audioLevel={audioLevel} compact />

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
                      ? "bg-[#4285F4]/28 text-[#E8F0FE] border border-[#7CACF8]/60 focus-visible:outline-[#7CACF8]"
                      : "gemini-cta text-white active:scale-[0.985] focus-visible:outline-[#7CACF8]"
                  }`}
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{pttHeld ? "Talking…" : "Hold to talk"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleLive}
                  aria-label="Stop voice session"
                  title="Stop"
                  className="w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center bg-[#D96570]/16 hover:bg-[#D96570]/24 text-[#FFC2C9] border border-[#D96570]/42 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F26D7D] shrink-0 cursor-pointer"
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
                    ? "bg-white/[0.08] text-[#DFD0FA] border border-[#9B72CB]/35 opacity-90"
                    : buttonState.label === "Stop"
                      ? "bg-[#D96570]/16 hover:bg-[#D96570]/24 text-[#FFC2C9] border border-[#D96570]/42 focus-visible:outline-[#F26D7D]"
                      : "gemini-cta text-white active:scale-[0.985] focus-visible:outline-[#7CACF8]"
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
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] shrink-0 cursor-pointer ${
                state.screenEnabled
                  ? "bg-[#4285F4]/20 hover:bg-[#4285F4]/28 text-[#8AB4F8] border-[#7CACF8]/45"
                  : "bg-white/[0.05] hover:bg-white/[0.1] text-[#9AA8C5] border-white/[0.11]"
              }`}
            >
              {state.screenEnabled ? (
                <Monitor className="w-4 h-4" aria-hidden="true" />
              ) : (
                <MonitorOff className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={state.muted}
              aria-label={state.muted ? "Unmute microphone" : "Mute microphone"}
              title={state.muted ? "Muted — click to unmute" : "Mute"}
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B041] shrink-0 cursor-pointer ${
                state.muted
                  ? "bg-[#F5B041]/18 hover:bg-[#F5B041]/26 text-[#F5B041] border-[#F5B041]/42"
                  : "bg-white/[0.05] hover:bg-white/[0.1] text-[#9AA8C5] border-white/[0.11]"
              }`}
            >
              {state.muted ? (
                <MicOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="text-center text-[11px] text-[#8492AF]/85 select-none leading-none">
            {pttLive ? (
              <>
                <span>Hold</span>{" "}
                <span className="font-mono text-[10.5px] text-[#A8B4CC]">{shortcutLabel}</span>{" "}
                <span>to talk</span>
              </>
            ) : (
              <span className="font-mono text-[10.5px] text-[#A8B4CC]">{shortcutLabel}</span>
            )}
            <span className="mx-1.5 text-white/25" aria-hidden="true">
              ·
            </span>
            <span>Drag anywhere</span>
          </p>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
            isSettingsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
          aria-hidden={!isSettingsOpen}
          inert={!isSettingsOpen}
        >
          <div className="overflow-hidden min-h-0">
            <SettingsPanel
              mics={mics}
              micId={micId}
              onSelectMic={selectMic}
              speakers={speakers}
              speakerId={speakerId}
              onSelectSpeaker={selectSpeaker}
              speakerSelectionSupported={speakerSelectionSupported}
              onRefreshDevices={() => refreshDevices(true)}
              talkMode={talkMode}
              onSelectTalkMode={selectTalkMode}
            />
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
