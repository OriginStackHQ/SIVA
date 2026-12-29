import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Globe,
  MessageSquare,
  Mic,
  PlayCircle,
  Search,
  Users,
} from "lucide-react";
import { SivaIcon } from "../siva/SivaIcon";

const EASE_ENTRANCE = [0.22, 1, 0.36, 1] as const;

const WITHOUT_SIVA_STEPS = [
  {
    icon: MessageSquare,
    title: "Asking an AI in another tab",
    detail: "Take a screenshot, upload it, type what happened, then switch back",
    tag: "Copy & paste",
  },
  {
    icon: Globe,
    title: "Searching in a browser",
    detail: "Skim outdated help articles and forum threads for the right menu",
    tag: "Multiple tabs",
  },
  {
    icon: PlayCircle,
    title: "Scrubbing a video tutorial",
    detail: "Pause and replay just to catch one button buried on screen",
    tag: "Time lost",
  },
  {
    icon: Users,
    title: "Asking someone next to you",
    detail: "Wait for help or explain your screen over chat instead of finishing",
    tag: "Interrupted",
  },
];

export function ProblemSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t overflow-x-clip"
    >
      <div className="max-w-[1120px] mx-auto px-5 sm:px-6">
        <div className="max-w-[56ch] mx-auto text-center">
          <h2
            id="problem-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            The Answer Is Always in Another Tab.
          </h2>
          <p className="mt-5 text-[17px] leading-[1.62] text-ink-2 max-w-[46ch] mx-auto">
            Switching windows to ask a chatbot or skim old threads pulls you out
            of what you are doing. SIVA stays right where you work and gives one
            clear step.
          </p>
        </div>

        <div className="mt-14 sm:mt-16 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
          {/* Left: Without SIVA — the everyday detours */}
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: EASE_ENTRANCE }}
            className="group rounded-[26px] border border-line bg-surface/65 p-6 sm:p-8 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-line">
                <div className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                  <Search className="w-3.5 h-3.5 text-ink-3" aria-hidden="true" />
                  <span>Without SIVA</span>
                </div>
                <span className="font-mono text-[11px] text-ink-3">
                  Back &amp; forth
                </span>
              </div>

              <ul className="mt-2 divide-y divide-line">
                {WITHOUT_SIVA_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <motion.li
                      key={step.title}
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{
                        duration: 0.4,
                        delay: idx * 0.06,
                        ease: EASE_ENTRANCE,
                      }}
                      className="py-4 flex items-start justify-between gap-4 transition-opacity duration-200 group-hover:opacity-80 hover:!opacity-100"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 w-8 h-8 rounded-lg bg-surface-subtle border border-line inline-flex items-center justify-center shrink-0 text-ink-3"
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14.5px] font-medium text-ink-strong leading-snug">
                            {step.title}
                          </p>
                          <p className="mt-0.5 text-[13px] text-ink-3 leading-snug">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-1 pt-1 text-[11px] font-mono text-ink-3">
                        <span className="hidden sm:inline whitespace-nowrap">
                          {step.tag}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            </div>

            <p className="mt-6 pt-4 border-t border-line font-mono text-[11.5px] text-ink-3">
              Switch window · Explain again · Lose your place
            </p>
          </motion.div>

          {/* Right: With SIVA — single quiet exchange in place */}
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.1, ease: EASE_ENTRANCE }}
            className="relative rounded-[26px] gemini-glass p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
          >
            {/* Subtle top accent hairline matching the real companion window */}
            <div
              aria-hidden="true"
              className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-accent-1/85 via-accent-3/85 to-accent-2/85"
            />

            <div>
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-line">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-strong">
                  <SivaIcon size="sm" />
                  <span>With SIVA</span>
                </div>
                <span className="font-mono text-[11px] px-2.5 py-1 rounded-md border border-line bg-surface-subtle text-ink-2">
                  Ctrl+Shift+Space
                </span>
              </div>

              <div className="mt-8 space-y-6">
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 w-8 h-8 rounded-full bg-surface-subtle border border-line inline-flex items-center justify-center shrink-0 text-ink-2"
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-ink-3">
                      You ask out loud
                    </p>
                    <p className="mt-1.5 text-[18px] sm:text-[19px] font-medium text-ink-strong leading-snug tracking-[-0.015em]">
                      “How do I save this as PDF?”
                    </p>
                  </div>
                </div>

                <div className="h-px bg-line/70 ml-11" aria-hidden="true" />

                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 w-8 h-8 rounded-full bg-surface border border-line inline-flex items-center justify-center shrink-0"
                  >
                    <SivaIcon size="sm" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-accent-2">
                      SIVA answers quietly
                    </p>
                    <p className="mt-1.5 text-[18px] sm:text-[19px] font-semibold text-ink-strong leading-snug tracking-[-0.015em]">
                      Open the File menu, top left.
                    </p>
                    <p className="mt-2 text-[14px] text-ink-2 leading-relaxed">
                      One short instruction while your work stays open right in front of you.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-8 pt-4 border-t border-line font-mono text-[11.5px] text-ink-3">
              Stay in your app · Hear one step · Keep moving
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
