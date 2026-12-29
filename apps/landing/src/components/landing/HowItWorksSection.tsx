import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { SessionStatus } from "../../core/session";
import { SivaWidget, type MockupTranscriptLine } from "../siva/SivaWidget";

interface StepSpec {
  id: string;
  number: string;
  title: string;
  body: string;
  status: SessionStatus;
  screenOn: boolean;
  pttHeld: boolean;
  transcriptOpen: boolean;
  transcript: MockupTranscriptLine[];
}

const STEPS: StepSpec[] = [
  {
    id: "step-1",
    number: "01",
    title: "Hold and Talk.",
    body: "Ask out loud in plain words—no typing, no wake word, and no hunting for the exact menu name.",
    status: "Hearing you",
    screenOn: false,
    pttHeld: true,
    transcriptOpen: false,
    transcript: [],
  },
  {
    id: "step-2",
    number: "02",
    title: "It Looks Only If Needed.",
    body: "Screen starts off. When you switch it on, SIVA looks at your main screen only when the AI asks for context.",
    status: "Thinking",
    screenOn: true,
    pttHeld: false,
    transcriptOpen: false,
    transcript: [],
  },
  {
    id: "step-3",
    number: "03",
    title: "Hear It, Read It.",
    body: "Get a calm voice answer and live transcript together. SIVA never moves your mouse or clicks for you.",
    status: "Speaking",
    screenOn: true,
    pttHeld: false,
    transcriptOpen: true,
    transcript: [
      {
        id: "s3-q",
        role: "user",
        text: "Where do I change the margins here?",
        language: "English",
        langCode: "en",
        isFinal: true,
      },
      {
        id: "s3-a",
        role: "assistant",
        text: "Click Layout in the top bar, then choose Margins on the far left.",
        langCode: "en",
        isFinal: true,
      },
    ],
  },
];

export function HowItWorksSection() {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { rootMargin: "-38% 0px -38% 0px", threshold: 0.1 }
    );
    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [prefersReduced]);

  const current = STEPS[activeIndex];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t"
    >
      <div
        aria-hidden="true"
        className="siva-glow-green pointer-events-none absolute top-[28%] right-[-4%] w-[480px] h-[480px] rounded-full opacity-90"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6">
        <div className="max-w-[54ch] mb-14 sm:mb-16">
          <h2
            id="how-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            How It Works.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.6] text-ink-2">
            Three quiet steps from stuck to sorted.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-6 flex flex-col">
            {STEPS.map((step, index) => {
              const active = index === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    stepRefs.current[index] = el;
                  }}
                  type="button"
                  data-step-index={index}
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={active}
                  className="group relative text-left py-8 sm:py-10 border-b border-line first:border-t flex items-start gap-6 cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="relative w-[2px] self-stretch rounded-full bg-line shrink-0 overflow-hidden"
                  >
                    {active && (
                      <motion.span
                        layoutId="how-active-rail"
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 bg-accent-1 rounded-full"
                      />
                    )}
                  </span>

                  <div className="flex-1">
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-mono text-[12.5px] tabular-nums transition-colors duration-200 ${
                          active ? "text-accent-1" : "text-ink-4"
                        }`}
                      >
                        {step.number}
                      </span>
                      <h3
                        className={`font-display text-[23px] sm:text-[26px] font-bold tracking-[-0.025em] transition-colors duration-200 ${
                          active
                            ? "text-ink-strong"
                            : "text-ink-2/70 group-hover:text-ink-strong"
                        }`}
                      >
                        {step.title}
                      </h3>
                    </div>

                    <p
                      className={`mt-3 pl-9 text-[16px] leading-[1.62] max-w-[42ch] transition-colors duration-200 ${
                        active ? "text-ink-2" : "text-ink-3/70"
                      }`}
                    >
                      {step.body}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-6 lg:sticky lg:top-28 flex justify-center lg:justify-end">
            <SivaWidget
              status={current.status}
              screenOn={current.screenOn}
              pttMode={activeIndex < 2}
              pttHeld={current.pttHeld}
              transcriptOpen={current.transcriptOpen}
              transcript={current.transcript}
              audioLevel={current.status === "Hearing you" ? 0.78 : 0.35}
              onToggleScreen={() =>
                setActiveIndex((prev) => (prev === 0 ? 1 : prev))
              }
              caption={`Step ${current.number} · ${
                current.transcriptOpen ? "Transcript expanded" : "Compact bar"
              }`}
              interactiveLabel={`How it works step ${current.number}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
