import { AlertCircle, AudioLines, Ear, Loader2, MicOff, Square } from "lucide-react";
import type { SessionStatus } from "../core/session";

interface StatusIndicatorProps {
  status: SessionStatus;
  muted: boolean;
  errorMessage: string | null;
  inline?: boolean;
}

const STATUS_META: Record<SessionStatus, { colorClass: string; textClass: string }> = {
  Stopped: { colorClass: "text-[#8492AF]", textClass: "text-[#A8B4CC]" },
  Starting: { colorClass: "text-[#B28CE6]", textClass: "text-[#DFD0FA]" },
  Ready: { colorClass: "text-[#8AB4F8]", textClass: "text-[#DCE6F7]" },
  Listening: { colorClass: "text-[#7CACF8]", textClass: "text-[#ECF1FB]" },
  "Hearing you": { colorClass: "text-[#8AB4F8]", textClass: "text-[#E8F0FE]" },
  Thinking: { colorClass: "text-[#C49CF7]", textClass: "text-[#EFE6FC]" },
  Speaking: { colorClass: "text-[#E49AA2]", textClass: "text-[#FDECEF]" },
  Error: { colorClass: "text-[#F26D7D]", textClass: "text-[#FFC2C9]" },
};

function IndicatorGlyph({ status, muted }: { status: SessionStatus; muted: boolean }) {
  if (status === "Error") {
    return <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
  if (status === "Starting") {
    return <Loader2 className="w-3.5 h-3.5 shrink-0 animate-siva-spin" aria-hidden="true" />;
  }
  if (muted && status !== "Stopped") {
    return <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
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
}: StatusIndicatorProps) {
  const meta = STATUS_META[status];
  const effectiveColor =
    muted && status !== "Stopped" && status !== "Error" ? "text-[#F5B041]" : meta.colorClass;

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
          inline ? "truncate" : "justify-center text-[14px] font-medium"
        }`}
      >
        <span className={`flex items-center justify-center shrink-0 ${effectiveColor}`}>
          <IndicatorGlyph status={status} muted={muted} />
        </span>
        <span className={meta.textClass}>{status}</span>
        {muted && (
          <>
            <span className="text-[#56637E]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#F5B041]">Muted</span>
          </>
        )}
      </div>

      {!inline && status === "Error" && errorMessage && (
        <p className="text-[12px] leading-snug text-[#FFC2C9] max-w-[290px]">{errorMessage}</p>
      )}
    </div>
  );
}
