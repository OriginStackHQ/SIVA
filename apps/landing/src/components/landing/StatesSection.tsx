import { useState } from "react";
import { motion } from "framer-motion";
import type { SessionStatus } from "../../core/session";
import { StateUiPreview } from "../siva/StateUiPreview";

const STATE_OPTIONS: { status: SessionStatus; level: number; note: string }[] = [
  { status: "Stopped", level: 0.06, note: "Idle floating bar · microphone released" },
  { status: "Starting", level: 0.16, note: "Starting session · connecting voice service" },
  { status: "Ready", level: 0.14, note: "Session connected · press to talk or speak" },
  { status: "Hearing you", level: 0.72, note: "Actively detecting your voice and capturing words" },
  { status: "Thinking", level: 0.28, note: "Preparing one clear step · screen only if enabled" },
  { status: "Speaking", level: 0.64, note: "Reading one clear step aloud" },
];

export function StatesSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = STATE_OPTIONS[selectedIndex];

  return (
    <section
      id="states"
      aria-labelledby="states-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6">
        <div className="max-w-[54ch] mx-auto text-center mb-10 sm:mb-12">
          <h2
            id="states-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            Every State, Clearly Shown.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.62] text-ink-2">
            Inspect the real desktop companion bar across all six states—no
            guesswork about when it is hearing you or looking.
          </p>
        </div>

        {/* Clean minimal state selector strip */}
        <div
          role="tablist"
          aria-label="Companion lifecycle states"
          className="flex flex-wrap items-center justify-center gap-1.5 mb-12"
        >
          {STATE_OPTIONS.map((item, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={item.status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedIndex(idx)}
                className={`relative min-h-[38px] px-3.5 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "text-canvas"
                    : "text-ink-2 hover:text-ink-strong"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="state-tab-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-ink-strong"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.status}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center">
          <StateUiPreview
            status={current.status}
            level={current.level}
            shortcutLabel="Ctrl+Shift+Space"
          />
          <p className="mt-5 text-center font-mono text-[12px] text-ink-3 min-h-[18px]">
            {current.note}
          </p>
        </div>
      </div>
    </section>
  );
}
