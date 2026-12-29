import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { Download, Play } from "lucide-react";
import type { SessionStatus, TalkMode } from "../../core/session";
import type { ThemeId } from "../../core/theme";
import { splitRevealUnits } from "../../core/languages";
import { SivaWidget, type MockupTranscriptLine } from "../siva/SivaWidget";

interface HeroSectionProps {
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
}

const HERO_QUESTION = "How do I save this as PDF?";
const HERO_ANSWER = "Open the File menu, top left.";
const EASE_ENTRANCE = [0.22, 1, 0.36, 1] as const;

export function HeroSection({ theme, onSelectTheme }: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const [status, setStatus] = useState<SessionStatus>("Stopped");
  const [talkMode, setTalkMode] = useState<TalkMode>("ptt");
  const [screenOn, setScreenOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [pttHeld, setPttHeld] = useState(false);
  // Transcript starts COLLAPSED so the hero shows the authentic compact 388 × 125 px floating bar
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0.08);
  const [transcript, setTranscript] = useState<MockupTranscriptLine[]>([]);

  const timersRef = useRef<number[]>([]);
  const levelTimerRef = useRef<number>(0);
  const holdingRef = useRef(false);

  const rotateX = useSpring(0, { stiffness: 180, damping: 26 });
  const rotateY = useSpring(0, { stiffness: 180, damping: 26 });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (levelTimerRef.current) {
      window.clearInterval(levelTimerRef.current);
      levelTimerRef.current = 0;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const runScriptedReply = useCallback(() => {
    setStatus("Thinking");
    setAudioLevel(0.18);
    setTranscript([
      {
        id: "hero-q",
        role: "user",
        text: HERO_QUESTION,
        language: "English",
        langCode: "en",
        isFinal: true,
      },
    ]);

    const t1 = window.setTimeout(() => {
      setStatus("Speaking");
      const chars = splitRevealUnits(HERO_ANSWER, "latin");
      let idx = 0;
      const step = () => {
        idx = Math.min(chars.length, idx + 2);
        const partial = chars.slice(0, idx).join("");
        setAudioLevel(0.5 + (idx % 4) * 0.1);
        setTranscript([
          {
            id: "hero-q",
            role: "user",
            text: HERO_QUESTION,
            language: "English",
            langCode: "en",
            isFinal: true,
          },
          {
            id: "hero-a",
            role: "assistant",
            text: partial,
            langCode: "en",
            isFinal: idx >= chars.length,
          },
        ]);
        if (idx < chars.length) {
          timersRef.current.push(window.setTimeout(step, 34));
        } else {
          timersRef.current.push(
            window.setTimeout(() => {
              setStatus(talkMode === "handsfree" ? "Listening" : "Ready");
              setAudioLevel(0.12);
            }, 900)
          );
        }
      };
      step();
    }, 520);
    timersRef.current.push(t1);
  }, [talkMode]);

  const handleLive = () => {
    clearTimers();
    setMuted(false);
    setStatus("Starting");
    timersRef.current.push(
      window.setTimeout(() => {
        if (talkMode === "handsfree") {
          setStatus("Listening");
          setAudioLevel(0.2);
          setTranscriptOpen(true);
          timersRef.current.push(window.setTimeout(runScriptedReply, 550));
        } else {
          setStatus("Ready");
          setAudioLevel(0.12);
        }
      }, 420)
    );
  };

  const handleStop = () => {
    clearTimers();
    setPttHeld(false);
    holdingRef.current = false;
    setStatus("Stopped");
    setMuted(false);
    setAudioLevel(0.06);
  };

  const handleHoldStart = () => {
    if (muted) return;
    clearTimers();
    holdingRef.current = true;
    setPttHeld(true);
    setStatus("Hearing you");
    setTranscriptOpen(true);
    setTranscript([
      {
        id: "hero-q-live",
        role: "user",
        text: "How do I save…",
        language: "English",
        langCode: "en",
        isFinal: false,
      },
    ]);
    let tick = 0;
    levelTimerRef.current = window.setInterval(() => {
      tick += 0.6;
      setAudioLevel(0.55 + Math.sin(tick) * 0.25);
    }, 90);
  };

  const handleHoldEnd = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setPttHeld(false);
    clearTimers();
    runScriptedReply();
  }, [clearTimers, runScriptedReply]);

  useEffect(() => {
    const onGlobalUp = () => {
      if (holdingRef.current) handleHoldEnd();
    };
    window.addEventListener("pointerup", onGlobalUp);
    window.addEventListener("pointercancel", onGlobalUp);
    return () => {
      window.removeEventListener("pointerup", onGlobalUp);
      window.removeEventListener("pointercancel", onGlobalUp);
    };
  }, [handleHoldEnd]);

  const handleMockupMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-ry * 4);
    rotateY.set(rx * 4);
  };

  const handleMockupLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <section
      id="top"
      aria-label="Introduction"
      className="relative min-h-[min(100svh,880px)] flex items-center pt-[104px] pb-20 sm:pt-[118px] sm:pb-24 overflow-x-clip"
    >
      {/* Ambient glows */}
      <div
        aria-hidden="true"
        className="siva-glow-blue pointer-events-none absolute top-[18%] right-[2%] w-[520px] h-[520px] rounded-full opacity-90"
      />
      <div
        aria-hidden="true"
        className="siva-glow-green pointer-events-none absolute bottom-[-18%] left-[-8%] w-[520px] h-[520px] rounded-full opacity-80"
      />
      <div
        aria-hidden="true"
        className="siva-glow-yellow pointer-events-none absolute top-[30%] left-[42%] w-[360px] h-[360px] rounded-full opacity-70"
      />

      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-center">
        <div className="lg:col-span-7 flex flex-col items-start">
          <motion.h1
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_ENTRANCE }}
            className="font-display font-extrabold tracking-[-0.045em] leading-[1.02] text-ink-strong text-[clamp(2.75rem,6.6vw,5.4rem)]"
          >
            Stuck on Your Screen? Just{" "}
            <span className="siva-word-gradient">Ask.</span>
          </motion.h1>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: EASE_ENTRANCE }}
            className="mt-6 text-[18px] leading-[1.62] text-ink-2 max-w-[46ch]"
          >
            SIVA — Smart Intelligent Voice Assistant — is a tiny voice guide for
            your desktop. Ask out loud in your language and follow along, one
            quiet step at a time.
          </motion.p>

          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24, ease: EASE_ENTRANCE }}
            className="mt-9 flex flex-wrap items-center gap-5"
          >
            <a
              href="#download"
              className="group siva-btn-primary inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full text-[15px] font-semibold whitespace-nowrap"
            >
              <Download
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
              <span>Download</span>
            </a>

            <a
              href="#how-it-works"
              className="group inline-flex items-center gap-2.5 min-h-[48px] px-2 text-[15px] font-medium text-ink-2 hover:text-ink-strong transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="w-8 h-8 rounded-full border border-line bg-surface flex items-center justify-center transition-all duration-200 group-hover:scale-105">
                <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" aria-hidden="true" />
              </span>
              <span>See how it works</span>
            </a>
          </motion.div>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.4, ease: EASE_ENTRANCE }}
            className="mt-9 font-mono text-[12.5px] text-ink-3"
          >
            Windows &amp; macOS{" "}
            <span className="mx-2 opacity-40" aria-hidden="true">
              /
            </span>{" "}
            <span className="whitespace-nowrap">Ctrl+Shift+Space</span>
          </motion.p>
        </div>

        {/* Authentic compact 388 × 125 px floating desktop bar (transcript collapsed by default!) */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: EASE_ENTRANCE }}
          className="lg:col-span-5 flex flex-col items-center lg:items-end"
          style={{ perspective: "1100px" }}
        >
          <motion.div
            onPointerMove={handleMockupMove}
            onPointerLeave={handleMockupLeave}
            style={prefersReduced ? undefined : { rotateX, rotateY }}
            className="w-full max-w-[392px]"
          >
            <SivaWidget
              status={status}
              muted={muted}
              screenOn={screenOn}
              pttMode={talkMode === "ptt"}
              pttHeld={pttHeld}
              audioLevel={audioLevel}
              transcriptOpen={transcriptOpen}
              transcript={transcript}
              onLiveClick={handleLive}
              onStopClick={handleStop}
              onHoldStart={handleHoldStart}
              onHoldEnd={handleHoldEnd}
              onToggleScreen={() => setScreenOn((prev) => !prev)}
              onToggleMute={() => setMuted((prev) => !prev)}
              onToggleTranscript={() => setTranscriptOpen((prev) => !prev)}
              onClearTranscript={() => setTranscript([])}
              talkMode={talkMode}
              onSelectTalkMode={(next) => {
                setTalkMode(next);
                if (status !== "Stopped") handleStop();
              }}
              theme={theme}
              onSelectTheme={onSelectTheme}
              caption="Interactive preview · click Live or Captions"
              interactiveLabel="Interactive SIVA floating desktop companion"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
