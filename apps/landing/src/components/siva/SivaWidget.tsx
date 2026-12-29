import { useId, useState } from "react";
import { motion } from "framer-motion";
import { Captions, Loader2, Minus, Radio, Settings, Square, Trash2, X } from "lucide-react";
import type { SessionStatus, TalkMode } from "../../core/session";
import type { ThemeId } from "../../core/theme";
import {
  MicFilled,
  MicOffFilled,
  MonitorFilled,
  MonitorOffFilled,
} from "./FilledIcons";
import { SettingsPanel } from "./SettingsPanel";
import { SivaIcon } from "./SivaIcon";
import { StatusIndicator } from "./StatusIndicator";
import { VoiceOrb } from "./VoiceOrb";

export interface MockupTranscriptLine {
  id: string;
  role: "user" | "assistant";
  text: string;
  language?: string;
  langCode?: string;
  isFinal?: boolean;
  interrupted?: boolean;
}

export interface SivaWidgetProps {
  /** Authentic SIVA desktop lifecycle status. */
  status: SessionStatus;
  muted?: boolean;
  screenOn?: boolean;
  pttMode?: boolean;
  pttHeld?: boolean;
  audioLevel?: number;
  shortcutLabel?: string;
  /** Compact by default — transcript is collapsed unless explicitly true or toggled on by the user. */
  transcriptOpen?: boolean;
  transcript?: MockupTranscriptLine[];
  caption?: string;
  /** Interactive callbacks (optional for showcase previews). */
  onLiveClick?: () => void;
  onStopClick?: () => void;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
  onToggleScreen?: () => void;
  onToggleMute?: () => void;
  onToggleTranscript?: () => void;
  onClearTranscript?: () => void;
  /** Enables the preview settings panel synced with page talk mode & theme. */
  talkMode?: TalkMode;
  onSelectTalkMode?: (mode: TalkMode) => void;
  theme?: ThemeId;
  onSelectTheme?: (theme: ThemeId) => void;
  interactiveLabel?: string;
  className?: string;
}

/**
 * Authentic 388px floating SIVA desktop companion shell matching SivaCompanionDemo
 * and StateUiPreview. Renders compact (transcript collapsed) by default so every
 * mockup doesn't force an expanded drawer.
 */
export function SivaWidget({
  status,
  muted = false,
  screenOn = false,
  pttMode = false,
  pttHeld = false,
  audioLevel = 0.14,
  shortcutLabel = "Ctrl+Shift+Space",
  transcriptOpen = false,
  transcript = [],
  caption,
  onLiveClick,
  onStopClick,
  onHoldStart,
  onHoldEnd,
  onToggleScreen,
  onToggleMute,
  onToggleTranscript,
  onClearTranscript,
  talkMode,
  onSelectTalkMode,
  theme,
  onSelectTheme,
  interactiveLabel = "SIVA floating desktop companion",
  className = "",
}: SivaWidgetProps) {
  const transcriptId = useId();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const isRunning =
    status === "Ready" ||
    status === "Listening" ||
    status === "Hearing you" ||
    status === "Thinking" ||
    status === "Speaking";
  const isStarting = status === "Starting";
  const isError = status === "Error";
  const showPttButton = pttMode && isRunning;
  const canOpenSettings = Boolean(onSelectTalkMode && onSelectTheme && talkMode && theme);

  const handleToggleSettings = () => {
    if (!canOpenSettings) return;
    setSettingsOpen((prev) => !prev);
  };

  if (minimized) {
    return (
      <div className={`w-full max-w-[392px] mx-auto ${className}`}>
        <div className="gemini-glass rounded-[22px] px-6 py-7 flex flex-col items-center text-center">
          <SivaIcon size="lg" className="mb-3" />
          <p className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient">
            SIVA
          </p>
          <p className="mt-1 text-[12.5px] text-ink-3">Minimized to tray</p>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="mt-4 h-9 px-4 rounded-xl bg-btn-neutral hover:bg-btn-hover text-[13px] font-medium text-ink-strong transition-colors cursor-pointer"
          >
            Reopen companion
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-[392px] mx-auto ${className}`}>
      <div
        data-testid="siva-widget"
        data-state={status}
        data-transcript-open={transcriptOpen ? "true" : "false"}
        aria-label={interactiveLabel}
        className={`gemini-glass relative flex flex-col overflow-hidden rounded-[22px] transition-all duration-200 ${
          isError ? "ring-1 ring-danger/40" : ""
        }`}
      >
        {/* Authentic 1.5px top accent hairline */}
        <div
          aria-hidden="true"
          className={`h-[1.5px] w-full shrink-0 transition-opacity duration-300 ${
            isRunning || isStarting
              ? "opacity-100 bg-gradient-to-r from-accent-1/90 via-accent-3/90 to-accent-2/85"
              : isError
                ? "opacity-100 bg-gradient-to-r from-danger/75 via-danger to-danger/75"
                : "opacity-35 bg-gradient-to-r from-transparent via-ink/30 to-transparent"
          }`}
        />

        {/* Window header bar matching real desktop shell */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <SivaIcon size="sm" />
            <span className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient whitespace-nowrap shrink-0 select-none">
              SIVA
            </span>
            <span className="text-ink-4/60 select-none" aria-hidden="true">
              ·
            </span>
            <StatusIndicator status={status} muted={muted} inline />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label="Minimize preview to tray"
              title="Minimize"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink-2 hover:text-ink-strong transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                onStopClick?.();
                setMinimized(true);
              }}
              aria-label="Close preview"
              title="Close"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral hover:bg-danger text-ink-2 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main control row */}
        <div className="flex flex-col gap-2.5 px-3.5 pb-3 pt-1">
          <div className="flex items-center gap-2">
            <VoiceOrb
              status={status}
              muted={muted}
              audioLevel={audioLevel}
              compact
            />

            {showPttButton ? (
              <>
                <motion.button
                  whileTap={muted ? undefined : { scale: 0.96 }}
                  type="button"
                  disabled={muted}
                  onPointerDown={onHoldStart}
                  onPointerUp={onHoldEnd}
                  onPointerCancel={onHoldEnd}
                  onPointerLeave={pttHeld ? onHoldEnd : undefined}
                  onKeyDown={(e) => {
                    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                      e.preventDefault();
                      onHoldStart?.();
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      onHoldEnd?.();
                    }
                  }}
                  aria-pressed={pttHeld}
                  aria-label="Hold to talk"
                  className={`flex-1 min-h-[40px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap select-none transition-all duration-150 ${
                    muted
                      ? "bg-[#FBBC04] text-[#111111] opacity-45 cursor-not-allowed"
                      : pttHeld
                        ? "bg-[#34A853] text-white cursor-pointer"
                        : "bg-[#FBBC04] hover:brightness-105 text-[#111111] cursor-pointer"
                  }`}
                >
                  <MicFilled className="w-3.5 h-3.5 shrink-0" />
                  <span>{pttHeld ? "Talking…" : "Hold to talk"}</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={onStopClick}
                  aria-label="Stop session"
                  title="Stop"
                  className="w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center bg-danger hover:brightness-110 text-white shrink-0 transition-all cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                </motion.button>
              </>
            ) : (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={isStarting}
                onClick={isRunning ? onStopClick : onLiveClick}
                className={`flex-1 min-h-[40px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold tracking-[0.01em] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                  isStarting
                    ? "bg-accent-2 text-white"
                    : isRunning
                      ? "bg-danger hover:brightness-110 text-white"
                      : "gemini-cta text-cta-ink"
                }`}
              >
                {isStarting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-siva-spin shrink-0" aria-hidden="true" />
                ) : isRunning ? (
                  <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                ) : (
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{isStarting ? "Starting" : isRunning ? "Stop" : "Live"}</span>
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onToggleScreen}
              aria-pressed={screenOn}
              aria-label={screenOn ? "Turn screen off" : "Turn screen on"}
              title={screenOn ? "Screen on" : "Screen off"}
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                screenOn
                  ? "bg-accent-1 text-white"
                  : "bg-btn-neutral hover:bg-btn-hover text-ink"
              }`}
            >
              {screenOn ? (
                <MonitorFilled className="w-4 h-4" />
              ) : (
                <MonitorOffFilled className="w-4 h-4" />
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              title={muted ? "Muted" : "Mute"}
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                muted
                  ? "bg-signal text-white"
                  : "bg-btn-neutral hover:bg-btn-hover text-ink"
              }`}
            >
              {muted ? (
                <MicOffFilled className="w-4 h-4" />
              ) : (
                <MicFilled className="w-4 h-4" />
              )}
            </motion.button>
          </div>

          {/* Utility row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onToggleTranscript?.();
                }}
                aria-expanded={transcriptOpen}
                aria-controls={transcriptId}
                aria-label={transcriptOpen ? "Hide transcript" : "Show transcript"}
                title={transcriptOpen ? "Hide transcript" : "Show transcript"}
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                  transcriptOpen
                    ? "bg-accent-1 text-white"
                    : "bg-btn-neutral hover:bg-btn-hover text-ink-2 hover:text-ink-strong"
                }`}
              >
                <Captions className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleToggleSettings}
                aria-expanded={settingsOpen}
                aria-label={settingsOpen ? "Hide settings" : "Show settings"}
                title="Settings"
                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                  settingsOpen
                    ? "bg-accent-1 text-white"
                    : "bg-btn-neutral hover:bg-btn-hover text-ink-2 hover:text-ink-strong"
                }`}
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <span className="font-mono text-[10.5px] text-ink-3 whitespace-nowrap">
              {shortcutLabel}
            </span>
          </div>
        </div>

        {/* Optional preview settings panel synced with page talk mode & theme */}
        {canOpenSettings && (
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
              settingsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
            aria-hidden={!settingsOpen}
          >
            <div className="overflow-hidden min-h-0">
              <SettingsPanel
                talkMode={talkMode!}
                onSelectTalkMode={onSelectTalkMode!}
                theme={theme!}
                onSelectTheme={onSelectTheme!}
                shortcutLabel={shortcutLabel}
              />
            </div>
          </div>
        )}

        {/* Transcript drawer — COLLAPSED by default, expands only when opened or explicitly shown */}
        <div
          id={transcriptId}
          aria-hidden={!transcriptOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
            transcriptOpen && !settingsOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden min-h-0">
            <div className="border-t border-line">
              <div className="flex items-center justify-between gap-2 pl-4 pr-2.5 pt-2.5 pb-1.5">
                <span className="text-[11px] font-medium tracking-[0.02em] text-ink-2 select-none">
                  Conversation
                </span>
                {onClearTranscript && (
                  <button
                    type="button"
                    onClick={onClearTranscript}
                    disabled={transcript.length === 0}
                    aria-label="Clear transcript"
                    className="h-6 px-2 rounded-md inline-flex items-center gap-1 bg-btn-neutral hover:bg-btn-hover text-[11px] font-medium text-ink disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="transcript-scroll px-4 pb-3.5 pt-1 max-h-[190px] overflow-y-auto divide-y divide-line">
                {transcript.length === 0 ? (
                  <p className="py-5 text-center text-[12.5px] text-ink-3">
                    {isRunning
                      ? "Listening for speech…"
                      : "Press Live to run the preview."}
                  </p>
                ) : (
                  transcript.map((entry) => {
                    const isUser = entry.role === "user";
                    return (
                      <article key={entry.id} className="py-2.5 first:pt-1 last:pb-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] mb-0.5">
                          <span
                            className={`font-semibold ${
                              isUser ? "text-ink-strong" : "gemini-text-gradient"
                            }`}
                          >
                            {isUser ? "You" : "SIVA"}
                          </span>
                          {isUser && entry.language && (
                            <>
                              <span className="text-ink-4" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono text-[10.5px] text-ink-2">
                                {entry.language}
                              </span>
                            </>
                          )}
                          {entry.isFinal === false && (
                            <>
                              <span className="text-ink-4" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-accent-1">
                                {isUser ? "Interim" : "Streaming"}
                              </span>
                            </>
                          )}
                        </div>
                        <p
                          lang={entry.langCode}
                          className={`text-[13px] leading-[1.52] ${
                            entry.isFinal === false ? "text-ink-2" : "text-ink"
                          }`}
                        >
                          {entry.text}
                          {entry.isFinal === false && (
                            <span
                              className="inline-block w-[2px] h-[0.95em] ml-1 align-[-0.1em] rounded-full bg-gradient-to-b from-accent-1 to-accent-2 animate-siva-breathe"
                              aria-hidden="true"
                            />
                          )}
                        </p>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {caption && (
        <p className="mt-3 text-center font-mono text-[11.5px] text-ink-3">
          {caption}
        </p>
      )}
    </div>
  );
}
