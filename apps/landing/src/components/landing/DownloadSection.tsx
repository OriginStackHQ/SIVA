import { useState } from "react";
import { Download } from "lucide-react";
import { SivaIcon } from "../siva/SivaIcon";

const RELEASES_URL = "https://github.com/OriginStackHQ/SIVA/releases/latest";

export const WINDOWS_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL || RELEASES_URL;
export const MAC_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_MAC_DOWNLOAD_URL || RELEASES_URL;

type PlatformId = "windows" | "mac";

function detectPlatform(): PlatformId {
  if (typeof navigator === "undefined") return "windows";
  return /mac/i.test(navigator.platform || navigator.userAgent)
    ? "mac"
    : "windows";
}

function AppleLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function WindowsLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 5.557 10.354 4.54v7.075H3V5.557zm8.248-1.14L21 3v8.615h-9.752V4.417zM3 12.502h7.354v7.075L3 18.56v-6.058zm8.248 0H21V21l-9.752-1.383v-7.115z" />
    </svg>
  );
}

const PLATFORMS: {
  id: PlatformId;
  label: string;
  sublabel: string;
  url: string;
  envVar: string;
}[] = [
  {
    id: "windows",
    label: "Download for Windows",
    sublabel: "Windows 10 / 11",
    url: WINDOWS_DOWNLOAD_URL,
    envVar: "WINDOWS_DOWNLOAD_URL",
  },
  {
    id: "mac",
    label: "Download for macOS",
    sublabel: "Apple Silicon & Intel",
    url: MAC_DOWNLOAD_URL,
    envVar: "MAC_DOWNLOAD_URL",
  },
];

export function DownloadSection() {
  const [detected] = useState<PlatformId>(detectPlatform);
  const [notice, setNotice] = useState("");

  // Place the visitor's detected OS first as the primary CTA
  const orderedPlatforms =
    detected === "mac" ? [PLATFORMS[1], PLATFORMS[0]] : PLATFORMS;

  return (
    <section
      id="download"
      aria-labelledby="download-heading"
      className="relative py-[clamp(96px,14vh,176px)] siva-hairline-t"
    >
      <div
        aria-hidden="true"
        className="siva-glow-green pointer-events-none absolute top-[20%] left-1/2 -translate-x-1/2 w-[540px] h-[360px] rounded-full opacity-90"
      />

      <div className="relative z-10 max-w-[720px] mx-auto px-5 sm:px-6 text-center">
        <div className="flex justify-center mb-7">
          <SivaIcon size="lg" />
        </div>

        <h2
          id="download-heading"
          className="font-display font-bold tracking-[-0.038em] leading-[1.04] text-ink-strong text-[clamp(2.25rem,5vw,3.6rem)]"
        >
          Stop Searching. Start Asking.
        </h2>
        <p className="mt-5 text-[17.5px] leading-[1.6] text-ink-2 max-w-[44ch] mx-auto">
          Download SIVA for Windows or macOS. Ask out loud and get one clear
          step at a time.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          {orderedPlatforms.map((platform, idx) => {
            const isPrimary = idx === 0;
            const Logo = platform.id === "mac" ? AppleLogo : WindowsLogo;
            const classes = isPrimary
              ? "group siva-btn-primary w-full sm:w-auto min-h-[52px] px-7 rounded-full inline-flex items-center justify-center gap-2.5 text-[15px] font-semibold whitespace-nowrap cursor-pointer"
              : "group w-full sm:w-auto min-h-[52px] px-7 rounded-full inline-flex items-center justify-center gap-2.5 text-[15px] font-semibold whitespace-nowrap bg-surface border border-line text-ink-strong hover:bg-surface-subtle transition-colors duration-150 cursor-pointer";

            if (platform.url) {
              return (
                <a
                  key={platform.id}
                  href={platform.url}
                  target="_blank"
                  rel="noreferrer"
                  className={classes}
                >
                  <Logo className="w-4 h-4 shrink-0" />
                  <span>{platform.label}</span>
                  <Download
                    className="w-4 h-4 shrink-0 opacity-75 transition-transform duration-200 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              );
            }

            return (
              <button
                key={platform.id}
                type="button"
                onClick={() =>
                  setNotice(
                    `${platform.label} link is not connected yet. Set ${platform.envVar} to enable direct downloads.`
                  )
                }
                className={classes}
              >
                <Logo className="w-4 h-4 shrink-0" />
                <span>{platform.label}</span>
                <Download
                  className="w-4 h-4 shrink-0 opacity-75 transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <p className="mt-6 font-mono text-[12px] text-ink-3">
          Windows &amp; macOS · Free download from GitHub Releases
        </p>

        {notice && (
          <p
            id="download-feedback"
            role="status"
            aria-live="polite"
            className="mt-4 text-[13.5px] leading-snug text-signal max-w-[46ch] mx-auto"
          >
            {notice}
          </p>
        )}
      </div>
    </section>
  );
}
