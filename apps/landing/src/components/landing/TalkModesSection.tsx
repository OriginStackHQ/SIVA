import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { SivaWidget } from "../siva/SivaWidget";

type TalkModeTab = "ptt" | "handsfree";

function detectMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac/i.test(navigator.platform || navigator.userAgent);
}

export function TalkModesSection() {
  const [mode, setMode] = useState<TalkModeTab>("ptt");
  const [isMac] = useState(detectMac);
  const [pressedKeys, setPressedKeys] = useState<Record<string, boolean>>({});

  const shortcutText = isMac ? "Cmd+Shift+Space" : "Ctrl+Shift+Space";
  const keyLabels = isMac
    ? [
        { id: "Meta", label: "Cmd" },
        { id: "Shift", label: "Shift" },
        { id: "Space", label: "Space" },
      ]
    : [
        { id: "Control", label: "Ctrl" },
        { id: "Shift", label: "Shift" },
        { id: "Space", label: "Space" },
      ];

  useEffect(() => {
    const normalize = (e: KeyboardEvent): string | null => {
      if (e.key === "Control") return "Control";
      if (e.key === "Meta") return "Meta";
      if (e.key === "Shift") return "Shift";
      if (e.code === "Space") return "Space";
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const id = normalize(e);
      if (!id) return;
      setPressedKeys((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const id = normalize(e);
      if (!id) return;
      setPressedKeys((prev) => ({ ...prev, [id]: false }));
    };

    const onBlur = () => setPressedKeys({});

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <section
      id="talk-modes"
      aria-labelledby="talk-modes-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t"
    >
      <div
        aria-hidden="true"
        className="siva-glow-yellow pointer-events-none absolute top-[24%] left-[-6%] w-[460px] h-[460px] rounded-full opacity-90"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
        <div className="lg:col-span-6">
          <h2
            id="talk-modes-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            Two Ways to Talk.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.62] text-ink-2 max-w-[46ch]">
            Hold to talk is the default for busy rooms. Switch to hands-free
            listening when you want to speak naturally—no wake word needed.
          </p>

          <div
            role="tablist"
            aria-label="Talk mode"
            className="mt-9 inline-flex p-1 rounded-full bg-surface-subtle border border-line"
          >
            {(
              [
                { id: "ptt", label: "Hold to talk" },
                { id: "handsfree", label: "Hands-free" },
              ] as const
            ).map((tab) => {
              const selected = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setMode(tab.id)}
                  className={`relative min-h-[42px] px-5 rounded-full text-[14px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    selected
                      ? "text-canvas"
                      : "text-ink-2 hover:text-ink-strong"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="talk-mode-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-ink-strong"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-10 pt-8 siva-hairline-t">
            <p className="font-mono text-[11.5px] text-ink-3 mb-4">
              Global shortcut · works from any app
            </p>
            <div className="inline-flex items-center gap-2" aria-label={`Shortcut ${shortcutText}`}>
              {keyLabels.map((k) => {
                const down = Boolean(pressedKeys[k.id]);
                return (
                  <kbd
                    key={k.id}
                    className={`siva-keycap inline-flex items-center justify-center min-w-[54px] h-[42px] px-3.5 rounded-[10px] font-mono text-[12.5px] font-medium ${
                      down ? "siva-keycap-pressed" : ""
                    }`}
                  >
                    {k.label}
                  </kbd>
                );
              })}
            </div>
          </div>
        </div>

        {/* Compact authentic floating bar — transcript collapsed! */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <SivaWidget
            status={mode === "ptt" ? "Ready" : "Listening"}
            pttMode={mode === "ptt"}
            shortcutLabel={shortcutText}
            transcriptOpen={false}
            audioLevel={mode === "ptt" ? 0.14 : 0.32}
            caption={
              mode === "ptt"
                ? "Hold to talk · default for busy rooms"
                : "Hands-free · stays quiet until you speak to SIVA"
            }
            interactiveLabel="Talk mode widget preview"
          />
        </div>
      </div>
    </section>
  );
}
