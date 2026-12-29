"use client";

import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import {
  applyTheme,
  readSavedTheme,
  saveTheme,
  watchSystemTheme,
  type ResolvedTheme,
  type ThemeId,
} from "./core/theme";
import { Navbar } from "./components/landing/Navbar";
import { HeroSection } from "./components/landing/HeroSection";
import { ProblemSection } from "./components/landing/ProblemSection";
import { HowItWorksSection } from "./components/landing/HowItWorksSection";
import { StatesSection } from "./components/landing/StatesSection";
import { TalkModesSection } from "./components/landing/TalkModesSection";
import { LanguagesSection } from "./components/landing/LanguagesSection";
import { MannersSection } from "./components/landing/MannersSection";
import { PrivacySection } from "./components/landing/PrivacySection";
import { DownloadSection } from "./components/landing/DownloadSection";
import { Footer } from "./components/landing/Footer";

export default function App() {
  const [theme, setTheme] = useState<ThemeId>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  const handleSelectTheme = useCallback((next: ThemeId) => {
    setTheme(next);
    saveTheme(next);
    setResolvedTheme(applyTheme(next));
  }, []);

  const handleToggleTheme = useCallback(() => {
    handleSelectTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [handleSelectTheme, resolvedTheme]);

  useEffect(() => {
    const saved = readSavedTheme();
    setTheme(saved);
    setResolvedTheme(applyTheme(saved));
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    return watchSystemTheme(() => setResolvedTheme(applyTheme("system")));
  }, [theme]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-canvas text-ink">
        <div
          aria-hidden="true"
          className="siva-site-grid pointer-events-none fixed inset-0 z-0"
        />
        <div className="relative z-10">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-accent-1 focus:text-white focus:font-semibold"
          >
            Skip to main content
          </a>

          <Navbar
            resolvedTheme={resolvedTheme}
            onToggleTheme={handleToggleTheme}
          />

          <main id="main-content" className="overflow-x-clip">
            <HeroSection theme={theme} onSelectTheme={handleSelectTheme} />
            <ProblemSection />
            <HowItWorksSection />
            <StatesSection />
            <TalkModesSection />
            <LanguagesSection />
            <MannersSection />
            <PrivacySection />
            <DownloadSection />
          </main>

          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
}
