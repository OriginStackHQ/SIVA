import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AudioLines, MicOff, Server } from "lucide-react";
import { MonitorFilled, MonitorOffFilled } from "../siva/FilledIcons";
import { SivaWidget } from "../siva/SivaWidget";

const EASE_ENTRANCE = [0.22, 1, 0.36, 1] as const;

const PRIVACY_ITEMS = [
  {
    icon: MonitorOffFilled,
    title: "Screen stays off by default",
    detail:
      "Even after you switch it on, SIVA only views your main screen when the AI asks for context.",
  },
  {
    icon: MicOff,
    title: "Stop releases your mic immediately",
    detail:
      "Ending a session closes microphone access right away. There is no wake word listening in the background.",
  },
  {
    icon: AudioLines,
    title: "Voice processed only while active",
    detail:
      "Your spoken audio is turned into text and voice replies only during an active session.",
  },
  {
    icon: Server,
    title: "Context used only for your question",
    detail:
      "Your words—and a single screenshot only when requested while Screen is on—are used solely to answer that step.",
  },
];

export function PrivacySection() {
  const prefersReduced = useReducedMotion();
  const [screenOn, setScreenOn] = useState(false);

  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="siva-glow-blue pointer-events-none absolute top-[24%] right-[-4%] w-[460px] h-[460px] rounded-full opacity-80"
      />

      <div className="relative z-10 max-w-[1120px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
        {/* Left: Calm, scannable permission facts */}
        <div className="lg:col-span-6">
          <h2
            id="privacy-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            You Decide What It Sees.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.62] text-ink-2 max-w-[46ch]">
            No background capture and no wake word listening for your name.
            Every permission stays right inside the bar.
          </p>

          <ul className="mt-9 divide-y divide-line border-y border-line">
            {PRIVACY_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.title}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.05,
                    ease: EASE_ENTRANCE,
                  }}
                  className="py-4 flex items-start gap-3.5"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 w-8 h-8 rounded-lg bg-surface-subtle border border-line inline-flex items-center justify-center shrink-0 text-ink-2"
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-ink-strong leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-[1.58] text-ink-2">
                      {item.detail}
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </div>

        {/* Right: Authentic compact SIVA desktop bar with live Screen toggle */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_ENTRANCE }}
          className="lg:col-span-6 flex flex-col items-center lg:items-end"
        >
          <div className="w-full max-w-[392px] flex flex-col items-center">
            <SivaWidget
              status="Stopped"
              screenOn={screenOn}
              transcriptOpen={false}
              onToggleScreen={() => setScreenOn((prev) => !prev)}
              interactiveLabel="Interactive SIVA bar for toggling Screen sharing"
            />

            {/* Clean matching control & honest state line underneath the real bar */}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={screenOn}
                onClick={() => setScreenOn((prev) => !prev)}
                className={`inline-flex items-center gap-2.5 min-h-[42px] px-4 rounded-full border transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent-1 ${
                  screenOn
                    ? "bg-accent-1/12 border-accent-1/45 text-accent-1"
                    : "bg-surface border-line text-ink-strong hover:bg-surface-subtle"
                }`}
              >
                {screenOn ? (
                  <MonitorFilled className="w-4 h-4 shrink-0" />
                ) : (
                  <MonitorOffFilled className="w-4 h-4 shrink-0 text-ink-2" />
                )}
                <span className="text-[14px] font-semibold">
                  Screen is {screenOn ? "On" : "Off"}
                </span>
                <span
                  aria-hidden="true"
                  className={`relative ml-1 w-9 h-5 rounded-full p-[2px] transition-colors duration-200 ${
                    screenOn ? "bg-accent-1" : "bg-surface-subtle border border-line"
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 520, damping: 32 }}
                    className={`block w-3.5 h-3.5 rounded-full bg-white shadow-sm ${
                      screenOn ? "ml-auto" : "mr-auto"
                    }`}
                  />
                </span>
              </button>
            </div>

            <p className="mt-3 text-center font-mono text-[11.5px] leading-relaxed text-ink-3 max-w-[36ch]">
              {screenOn
                ? "Screen shared only when the AI asks for context."
                : "Default · nothing captured. Click the Screen button above."}
            </p>
            <p className="mt-2 text-center text-[12px] text-ink-3 max-w-[36ch]">
              Demo switch only · Never controls your mouse, keyboard, or opens apps.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
