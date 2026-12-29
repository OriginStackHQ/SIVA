import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MicFilled, MicOffFilled } from "../siva/FilledIcons";

function MannerColumn({
  index,
  title,
  body,
  demo,
}: {
  index: string;
  title: string;
  body: string;
  demo: (active: boolean) => React.ReactNode;
}) {
  const [active, setActive] = useState(false);

  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={title}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => setActive((prev) => !prev)}
      className="group relative py-10 md:py-2 md:px-8 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 md:border-r last:border-b-0 last:md:border-r-0 border-line flex flex-col justify-between min-h-[250px] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-accent-1 rounded-[8px]"
    >
      <div>
        <span className="font-mono text-[12px] text-ink-4 tabular-nums">
          {index}
        </span>
        <h3 className="mt-3 font-display text-[23px] font-bold tracking-[-0.025em] text-ink-strong transition-transform duration-200 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-0.5">
          {title}
        </h3>
        <p className="mt-3 text-[16px] leading-[1.62] text-ink-2 max-w-[34ch]">
          {body}
        </p>
      </div>

      <div className="mt-10 pt-5 siva-hairline-t">{demo(active)}</div>
    </div>
  );
}

export function MannersSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="manners"
      aria-labelledby="manners-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6">
        <div className="max-w-[50ch] mb-14 md:mb-16">
          <h2
            id="manners-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            Built With Good Manners.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.62] text-ink-2">
            Helpful when you ask. Quiet when you do not.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3">
          <MannerColumn
            index="01"
            title="Interrupt Anytime"
            body="Speak right over a reply if you already spotted the button. SIVA stops immediately."
            demo={(active) => (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-end gap-[3px] h-6" aria-hidden="true">
                  {[0.6, 1, 0.75, 0.9, 0.45].map((h, i) => (
                    <motion.span
                      key={i}
                      animate={{
                        scaleY: active ? 0.2 : prefersReduced ? h : [h * 0.4, h, h * 0.55],
                      }}
                      transition={
                        active || prefersReduced
                          ? { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                          : {
                              duration: 0.9 + i * 0.12,
                              repeat: Infinity,
                              repeatType: "reverse",
                              ease: "easeInOut",
                            }
                      }
                      style={{ transformOrigin: "bottom" }}
                      className={`w-[3px] h-6 rounded-full transition-colors duration-200 ${
                        active ? "bg-accent-2" : "bg-ink-4/70"
                      }`}
                    />
                  ))}
                </div>
                <span
                  className={`font-mono text-[12px] transition-colors ${
                    active ? "text-accent-2" : "text-ink-3"
                  }`}
                >
                  {active ? "Stopped · listening" : "Hover or tap"}
                </span>
              </div>
            )}
          />

          <MannerColumn
            index="02"
            title="Stays Quiet"
            body="Chatting beside your desk? SIVA stays silent when you aren’t speaking to it."
            demo={(active) => (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[14px] text-ink truncate">
                  “Lunch in ten minutes?”
                </span>
                <span
                  className={`font-mono text-[12px] shrink-0 transition-colors ${
                    active ? "text-accent-1" : "text-ink-3"
                  }`}
                >
                  {active ? "Quiet · listening" : "No reply"}
                </span>
              </div>
            )}
          />

          <MannerColumn
            index="03"
            title="One-Tap Mute"
            body="Pause your microphone without ending your session or clearing the transcript."
            demo={(active) => (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <motion.div
                    animate={{ scale: active ? 1.05 : 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-200 ${
                      active
                        ? "bg-signal text-white"
                        : "bg-btn-neutral text-ink-strong"
                    }`}
                  >
                    {active ? (
                      <MicOffFilled className="w-4 h-4" />
                    ) : (
                      <MicFilled className="w-4 h-4" />
                    )}
                  </motion.div>
                  <span className="text-[14px] font-medium text-ink-strong">
                    {active ? "Ready · Muted" : "Ready"}
                  </span>
                </div>
                <span className="font-mono text-[12px] text-ink-3">
                  {active ? "Still open" : "Tap to mute"}
                </span>
              </div>
            )}
          />
        </div>
      </div>
    </section>
  );
}
