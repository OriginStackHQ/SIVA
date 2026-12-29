import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  SIVA_LANGUAGES,
  getLanguageByCode,
  splitRevealUnits,
} from "../../core/languages";
import { SivaWidget } from "../siva/SivaWidget";

export function LanguagesSection() {
  const prefersReduced = useReducedMotion();
  const [selectedCode, setSelectedCode] = useState("en");
  const activeLang = getLanguageByCode(selectedCode);
  const [revealedAnswer, setRevealedAnswer] = useState(activeLang.sampleAnswer);

  useEffect(() => {
    const lang = getLanguageByCode(selectedCode);
    if (prefersReduced) {
      setRevealedAnswer(lang.sampleAnswer);
      return;
    }

    const units = splitRevealUnits(lang.sampleAnswer, lang.script);
    const delayMs = lang.script === "indic" ? 130 : 32;
    let index = 0;
    setRevealedAnswer("");

    const timer = window.setInterval(() => {
      index = Math.min(units.length, index + (lang.script === "indic" ? 1 : 2));
      setRevealedAnswer(units.slice(0, index).join(""));
      if (index >= units.length) {
        window.clearInterval(timer);
      }
    }, delayMs);

    return () => window.clearInterval(timer);
  }, [selectedCode, prefersReduced]);

  const isDone = revealedAnswer.length >= activeLang.sampleAnswer.length;

  return (
    <section
      id="languages"
      aria-labelledby="languages-heading"
      className="relative py-[clamp(88px,13vh,164px)] siva-hairline-t"
    >
      <div
        aria-hidden="true"
        className="siva-glow-blue pointer-events-none absolute bottom-[16%] right-[-4%] w-[500px] h-[500px] rounded-full opacity-90"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
        <div className="lg:col-span-6">
          <h2
            id="languages-heading"
            className="font-display font-bold tracking-[-0.035em] leading-[1.06] text-ink-strong text-[clamp(2rem,4.4vw,3.4rem)]"
          >
            Speaks Your Language.
          </h2>
          <p className="mt-4 text-[17px] leading-[1.62] text-ink-2 max-w-[48ch]">
            Ask in English or nine Indian languages. SIVA detects what you spoke
            and streams it live when you open the transcript panel.
          </p>

          <div
            role="radiogroup"
            aria-label="Choose a preview language"
            className="mt-9 flex flex-wrap gap-x-1 gap-y-2"
          >
            {SIVA_LANGUAGES.map((lang) => {
              const selected = lang.code === selectedCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedCode(lang.code)}
                  className={`relative min-h-[44px] px-3.5 py-2 rounded-full inline-flex items-center justify-center transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    selected
                      ? "text-ink-strong"
                      : "text-ink-2/75 hover:text-ink-strong"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="lang-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-surface border border-line shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    lang={lang.code}
                    className="relative z-10 text-[15.5px] font-medium leading-none"
                  >
                    {lang.nativeName}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-7 font-mono text-[11.5px] text-ink-3 leading-relaxed">
            Showing{" "}
            <span className="text-ink-strong">{activeLang.englishName}</span>
            {" · "}
            Indian-script samples are drafts for native-speaker review.
          </p>
        </div>

        {/* Transcript intentionally expanded here to demonstrate live multilingual detection */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <SivaWidget
            status="Speaking"
            transcriptOpen
            audioLevel={0.48}
            transcript={[
              {
                id: `lang-q-${activeLang.code}`,
                role: "user",
                text: activeLang.sampleQuestion,
                language: activeLang.englishName,
                langCode: activeLang.code,
                isFinal: true,
              },
              {
                id: `lang-a-${activeLang.code}`,
                role: "assistant",
                text: revealedAnswer || activeLang.sampleAnswer,
                langCode: activeLang.code,
                isFinal: isDone,
              },
            ]}
            caption={
              activeLang.script === "indic"
                ? `${activeLang.englishName} · word-by-word reveal preserves script shaping`
                : "English · character-by-character live transcript"
            }
            interactiveLabel={`Language preview in ${activeLang.englishName}`}
          />
        </div>
      </div>
    </section>
  );
}
