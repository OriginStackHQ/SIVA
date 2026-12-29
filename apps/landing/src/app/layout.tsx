import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/jetbrains-mono/500.css";
import "../index.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://siva.originstack.co";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SIVA — Smart Intelligent Voice Assistant",
    template: "%s | SIVA",
  },
  description:
    "SIVA (Smart Intelligent Voice Assistant) is a desktop voice guide for Windows and macOS. Ask out loud in your language and follow along, one step at a time.",
  applicationName: "SIVA",
  keywords: [
    "SIVA",
    "Smart Intelligent Voice Assistant",
    "desktop voice assistant",
    "voice guide",
    "AI desktop companion",
    "Windows voice assistant",
    "macOS voice assistant",
    "multilingual voice assistant",
    "Gnani",
  ],
  authors: [{ name: "OriginStack", url: "https://originstack.co" }],
  creator: "OriginStack",
  publisher: "OriginStack",
  category: "technology",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "SIVA",
    title: "SIVA — Smart Intelligent Voice Assistant",
    description:
      "SIVA (Smart Intelligent Voice Assistant) is a desktop voice guide for Windows and macOS. Ask out loud in your language and follow along, one step at a time.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "SIVA — Smart Intelligent Voice Assistant",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SIVA — Smart Intelligent Voice Assistant",
    description:
      "SIVA (Smart Intelligent Voice Assistant) is a desktop voice guide for Windows and macOS. Ask out loud in your language and follow along, one step at a time.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.svg",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#060608",
};

const themeScript = `(function(){try{var pref=window.localStorage.getItem("siva.theme")||"dark";var resolved=pref==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):pref==="light"?"light":"dark";document.documentElement.classList.toggle("dark",resolved==="dark");document.documentElement.dataset.theme=resolved;document.documentElement.dataset.themePreference=pref;}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;500;600&family=Noto+Sans+Gujarati:wght@400;500;600&family=Noto+Sans+Gurmukhi:wght@400;500;600&family=Noto+Sans+Kannada:wght@400;500;600&family=Noto+Sans+Malayalam:wght@400;500;600&family=Noto+Sans+Tamil:wght@400;500;600&family=Noto+Sans+Telugu:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
