import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import type { ResolvedTheme } from "../../core/theme";
import { SivaIcon } from "../siva/SivaIcon";

interface NavbarProps {
  resolvedTheme: ResolvedTheme;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#languages", label: "Languages" },
  { href: "#privacy", label: "Privacy" },
];

export function Navbar({ resolvedTheme, onToggleTheme }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    if (mobileOpen) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [mobileOpen]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
        scrolled
          ? "bg-canvas/82 backdrop-blur-2xl border-b border-line"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <motion.div
        aria-hidden="true"
        className="siva-scroll-progress h-[2px] w-full origin-left opacity-85"
        style={{ scaleX: smoothProgress }}
      />

      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 h-[68px] flex items-center justify-between gap-8">
        <a
          href="#top"
          className="siva-logo-trigger inline-flex items-center gap-2.5 text-ink-strong rounded-[10px] py-1 pr-2 shrink-0 whitespace-nowrap"
          aria-label="SIVA home"
        >
          <SivaIcon size="md" />
          <span className="font-display text-[16px] font-extrabold tracking-[-0.025em]">
            SIVA
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative py-1.5 text-[14px] font-medium text-ink-2 hover:text-ink-strong transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {link.label}
              <span
                aria-hidden="true"
                className="block h-[1px] bg-ink-strong/80 origin-left scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-200 ease-[cubic-bezier(.16,1,.3,1)] mt-0.5"
              />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
            }
            title={
              resolvedTheme === "dark" ? "Light mode" : "Dark mode"
            }
            className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-btn-neutral hover:bg-btn-hover text-ink-2 hover:text-ink-strong transition-colors cursor-pointer"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <a
            href="#download"
            className="hidden md:inline-flex siva-btn-primary items-center justify-center min-h-[38px] px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap shrink-0"
          >
            Download
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden w-10 h-10 rounded-full inline-flex items-center justify-center bg-btn-neutral text-ink-strong cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-line bg-canvas/95 backdrop-blur-2xl px-5 pb-6 pt-3"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[48px] px-2 text-[16px] font-medium text-ink-2 hover:text-ink-strong border-b border-line transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#download"
              onClick={() => setMobileOpen(false)}
              className="siva-btn-primary mt-5 inline-flex items-center justify-center min-h-[48px] px-5 rounded-full text-[15px] font-semibold"
            >
              Download
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
