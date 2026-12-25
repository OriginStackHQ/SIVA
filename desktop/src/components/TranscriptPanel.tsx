import { useEffect, useRef } from "react";
import { AudioWaveform, Trash2 } from "lucide-react";
import type { TranscriptEntry } from "../core/session";

interface TranscriptPanelProps {
  transcripts: TranscriptEntry[];
  isSessionActive: boolean;
  onClear: () => void;
}

export function TranscriptPanel({ transcripts, isSessionActive, onClear }: TranscriptPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  const lastEntry = transcripts[transcripts.length - 1];
  const scrollTrigger = `${transcripts.length}:${lastEntry?.text.length ?? 0}:${lastEntry?.isFinal ?? ""}`;

  useEffect(() => {
    const container = scrollContainerRef.current;
    const anchor = bottomAnchorRef.current;
    if (!container || !anchor) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 180 || transcripts.length <= 2) {
      anchor.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [scrollTrigger, transcripts.length]);

  return (
    <section
      id="siva-transcript-region"
      aria-label="Conversation transcript"
      className="flex flex-col min-h-0 flex-1 border-t border-white/[0.08]"
    >
      <div className="flex items-center justify-between gap-2 pl-4 pr-2.5 pt-2 pb-1.5">
        <span className="text-[11px] font-medium tracking-[0.02em] text-[#8492AF] select-none">
          Conversation
        </span>
        <button
          type="button"
          onClick={onClear}
          disabled={!isSessionActive && transcripts.length === 0}
          aria-label="Clear transcript"
          title="Clear transcript without stopping"
          className="no-drag h-6 px-2 rounded-md inline-flex items-center gap-1 text-[11px] font-medium text-[#9AA8C5] hover:text-[#F4F6FC] hover:bg-white/[0.08] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#9AA8C5] disabled:cursor-not-allowed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CACF8] whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3 h-3" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>
      <div
        ref={scrollContainerRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="transcript-scroll no-drag flex-1 overflow-y-auto px-4 py-4 min-h-[164px] max-h-[290px] [mask-image:linear-gradient(to_bottom,transparent_0%,black_14px,black_calc(100%-14px),transparent_100%)]"
        data-testid="transcript-panel"
      >
        {transcripts.length === 0 ? (
          <div className="h-full min-h-[128px] flex flex-col items-center justify-center text-center px-3">
            <AudioWaveform className="w-4 h-4 text-[#7CACF8]/55 mb-2" aria-hidden="true" />
            <p className="text-[13px] font-medium text-[#C5D0E6]">
              {isSessionActive ? "Listening for speech…" : "No transcript yet"}
            </p>
            <p className="mt-0.5 text-[12px] text-[#8492AF]">
              {isSessionActive
                ? "Speech appears here in real time."
                : "Press Live or Ctrl+Shift+Space."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-white/[0.07]">
            {transcripts.map((entry) => {
              const isUser = entry.role === "user";

              return (
                <article
                  key={entry.id}
                  data-role={entry.role}
                  data-final={entry.isFinal ? "true" : "false"}
                  data-interrupted={entry.interrupted ? "true" : "false"}
                  className="py-2.5 first:pt-0.5 last:pb-1"
                >
                  <div className="flex items-center flex-wrap gap-x-1.5 text-[11px] mb-1">
                    <span
                      className={`font-semibold tracking-[0.01em] ${
                        isUser ? "text-[#E8EEFA]" : "gemini-text-gradient"
                      }`}
                    >
                      {isUser ? "You" : "SIVA"}
                    </span>

                    {isUser && entry.language && (
                      <>
                        <span className="text-[#56637E]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[10.5px] text-[#9AA8C5]">
                          {entry.language}
                        </span>
                      </>
                    )}

                    {!entry.isFinal && (
                      <>
                        <span className="text-[#56637E]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#8AB4F8]">
                          {isUser ? "Interim" : "Streaming"}
                        </span>
                      </>
                    )}

                    {entry.interrupted && (
                      <>
                        <span className="text-[#56637E]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#F5B041]">Interrupted</span>
                      </>
                    )}
                  </div>

                  <p
                    className={`text-[13.5px] leading-[1.54] whitespace-pre-wrap break-words ${
                      entry.isFinal ? "text-[#F4F6FC]" : "text-[#CDD6EA]"
                    }`}
                  >
                    {entry.text}
                    {!entry.isFinal && (
                      <span
                        className="inline-block w-[2px] h-[0.95em] ml-1 align-[-0.1em] rounded-full bg-gradient-to-b from-[#7CACF8] to-[#9B72CB] animate-siva-breathe"
                        aria-hidden="true"
                      />
                    )}
                  </p>
                </article>
              );
            })}
            <div ref={bottomAnchorRef} className="h-0.5 shrink-0" aria-hidden="true" />
          </div>
        )}
      </div>
    </section>
  );
}
