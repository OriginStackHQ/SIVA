import { AlertCircle, AudioLines, Ear, Loader2, Square } from "lucide-react";
import type { SessionStatus } from "../core/session";
import { MicOffFilled } from "./FilledIcons";

interface StatusIndicatorProps {
  status: SessionStatus;
  muted: boolean;
  errorMessage: string | null;
  inline?: boolean;
  setupNeeded?: boolean;
}

const STATUS_META: Record<SessionStatus, { colorClass: string; textClass: string }> = {
  Stopped: { colorClass: "text-ink-3", textClass: "text-ink" },
  Starting: { colorClass: "text-accent-2", textClass: "text-ink" },
  Ready: { colorClass: "text-accent-1", textClass: "text-ink" },
  Listening: { colorClass: "text-accent-1", textClass: "text-ink" },
  "Hearing you": { colorClass: "text-accent-1", textClass: "text-ink" },
  Thinking: { colorClass: "text-accent-3", textClass: "text-ink" },
  Speaking: { colorClass: "text-accent-2", textClass: "text-ink" },
  Error: { colorClass: "text-danger", textClass: "text-danger-text" },
};

function IndicatorGlyph({ status, muted }: { status: SessionStatus; muted: boolean }) {
  if (status === "Error") {
    return <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "Starting") {
    return <Loader2 className="w-3.5 h-3.5 shrink-0 animate-siva-spin" aria-hidden="true" />;
  }
  if (muted && status !== "Stopped") {
    return <MicOffFilled className="w-3.5 h-3.5 shrink-0" />;
  }
  if (status === "Thinking") {
    return (
      <span
        className="w-3 h-3 rounded-full border-[1.75px] border-current border-t-transparent animate-siva-spin shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (status === "Hearing you") {
    return <Ear className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "Speaking") {
    return <AudioLines className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "Ready") {
    return (
      <span
        className="w-2 h-2 rounded-full border-[1.5px] border-current shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (status === "Listening") {
    return (
      <span className="w-2 h-2 rounded-full bg-current animate-siva-breathe shrink-0" aria-hidden="true" />
    );
  }
  return <Square className="w-2 h-2 fill-current opacity-65 shrink-0" aria-hidden="true" />;
}

export function StatusIndicator({
  status,
  muted,
  errorMessage,
  inline = false,
  setupNeeded = false,
}: StatusIndicatorProps) {
  const showSetup = setupNeeded && status === "Stopped";
  const meta = STATUS_META[status];
  const effectiveColor = showSetup
    ? "text-signal"
    : muted && status !== "Stopped" && status !== "Error"
      ? "text-signal"
      : meta.colorClass;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="status-line"
      className={
        inline
          ? "flex items-center gap-1.5 min-w-0 text-[12px] font-medium tracking-[0.01em] whitespace-nowrap"
          : "flex flex-col items-center text-center gap-1.5 min-h-[44px] px-4"
      }
    >
      <div
        className={`flex items-center gap-1.5 ${
          inline ? "whitespace-nowrap" : "justify-center text-[14px] font-medium"
        }`}
      >
        <span className={`flex items-center justify-center shrink-0 ${effectiveColor}`}>
          {showSetup ? (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <IndicatorGlyph status={status} muted={muted} />
          )}
        </span>
        <span className={meta.textClass}>{showSetup ? "Setup needed" : status}</span>
        {!showSetup && muted && (
          <>
            <span className="text-ink-4" aria-hidden="true">
              ·
            </span>
            <span className="text-ink">Muted</span>
          </>
        )}
      </div>

      {!inline && status === "Error" && errorMessage && (
        <p className="text-[12px] leading-snug text-danger-text max-w-[290px]">{errorMessage}</p>
      )}
    </div>
  );
}
