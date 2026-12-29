import { SivaIcon } from "../siva/SivaIcon";

export function Footer() {
  return (
    <footer className="siva-hairline-t py-10">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-3.5">
          <a
            href="#top"
            className="siva-logo-trigger inline-flex items-center gap-2 text-ink-strong"
            aria-label="Back to top"
          >
            <SivaIcon size="sm" />
            <span className="font-display text-[15px] font-extrabold tracking-[-0.02em]">
              SIVA
            </span>
          </a>
          <span className="text-ink-4" aria-hidden="true">
            ·
          </span>
          <p className="text-[13.5px] text-ink-2">
            Windows &amp; macOS
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex items-center gap-6 text-[13.5px] text-ink-2"
        >
          <a
            href="#privacy"
            className="hover:text-ink-strong transition-colors py-1"
          >
            Privacy
          </a>
          <a
            href="mailto:contact@originstack.co"
            className="hover:text-ink-strong transition-colors py-1"
          >
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
