import {
  Captions,
  Loader2,
  Minus,
  Radio,
  Settings,
  Square,
  X,
} from "lucide-react";
import type { SessionStatus } from "../../core/session";
import {
  MicFilled,
  MonitorFilled,
  MonitorOffFilled,
} from "./FilledIcons";
import { SivaIcon } from "./SivaIcon";
import { StatusIndicator } from "./StatusIndicator";
import { VoiceOrb } from "./VoiceOrb";

interface StateUiPreviewProps {
  status: SessionStatus;
  level: number;
  shortcutLabel: string;
}

/**
 * Renders the authentic compact SIVA floating desktop companion bar for a
 * specific lifecycle state, matching the real product UI with no extra bottom bar.
 */
export function StateUiPreview({
  status,
  level,
  shortcutLabel,
}: StateUiPreviewProps) {
  const isStarting = status === "Starting";
  const isReady = status === "Ready";
  const isListening = status === "Listening";
  const isHearing = status === "Hearing you";
  const isThinking = status === "Thinking";
  const isSpeaking = status === "Speaking";
  const isError = status === "Error";

  const isRunning = isReady || isListening || isHearing || isThinking || isSpeaking;
  const screenOn = isThinking || isSpeaking;
  const buttonLabel = isStarting ? "Starting" : isRunning ? "Stop" : "Live";

  return (
    <div
      data-testid="state-ui-preview"
      data-state={status}
      className="w-full max-w-[392px] mx-auto"
    >
      <div
        className={`relative flex flex-col overflow-hidden rounded-[22px] gemini-glass transition-all duration-200 ${
          isError ? "ring-1 ring-danger/45" : ""
        }`}
      >
        {/* Top accent hairline */}
        <div
          aria-hidden="true"
          className={`h-[1.5px] w-full shrink-0 transition-opacity duration-300 ${
            isRunning || isStarting
              ? "opacity-100 bg-gradient-to-r from-accent-1/90 via-accent-3/90 to-accent-2/85"
              : isError
                ? "opacity-100 bg-gradient-to-r from-danger/70 via-danger/95 to-danger/70"
                : "opacity-35 bg-gradient-to-r from-transparent via-ink/30 to-transparent"
          }`}
        />

        {/* Window header bar */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <SivaIcon size="sm" />
            <span className="font-display text-[13px] font-bold tracking-[0.14em] gemini-text-gradient whitespace-nowrap shrink-0 select-none">
              SIVA
            </span>
            <span className="text-ink-4/60 select-none" aria-hidden="true">
              ·
            </span>
            <StatusIndicator status={status} muted={false} inline />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral text-ink-2"
            >
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral text-ink-2"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Main controls row */}
        <div className="flex flex-col gap-2.5 px-3.5 pb-3 pt-1">
          <div className="flex items-center gap-2">
            <VoiceOrb
              status={status}
              muted={false}
              audioLevel={level}
              compact
            />

            <div
              className={`flex-1 min-h-[40px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold tracking-[0.01em] whitespace-nowrap select-none transition-colors duration-200 ${
                isStarting
                  ? "bg-accent-2 text-white"
                  : isRunning
                    ? "bg-danger text-white"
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
              <span>{buttonLabel}</span>
            </div>

            <div
              aria-hidden="true"
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center shrink-0 transition-colors duration-200 ${
                screenOn
                  ? "bg-accent-1 text-white"
                  : "bg-btn-neutral text-ink"
              }`}
            >
              {screenOn ? (
                <MonitorFilled className="w-4 h-4" />
              ) : (
                <MonitorOffFilled className="w-4 h-4" />
              )}
            </div>

            <div
              aria-hidden="true"
              className={`w-[40px] h-[40px] rounded-xl inline-flex items-center justify-center shrink-0 transition-colors duration-200 ${
                isHearing
                  ? "bg-accent-1/16 text-accent-1 ring-1 ring-accent-1/40"
                  : "bg-btn-neutral text-ink"
              }`}
            >
              <MicFilled className="w-4 h-4" />
            </div>
          </div>

          {/* Utility row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral text-ink-2"
              >
                <Captions className="w-3.5 h-3.5" />
              </span>
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center bg-btn-neutral text-ink-2"
              >
                <Settings className="w-3.5 h-3.5" />
              </span>
            </div>

            <span className="font-mono text-[10.5px] text-ink-3 whitespace-nowrap">
              {shortcutLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
