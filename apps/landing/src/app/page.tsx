import App from "@/App";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://siva.originstack.co";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SIVA",
  alternateName: "Smart Intelligent Voice Assistant",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Windows, macOS",
  description:
    "SIVA (Smart Intelligent Voice Assistant) is a desktop voice guide for Windows and macOS. Ask out loud in your language and follow along, one step at a time.",
  url: siteUrl,
  downloadUrl: "https://github.com/OriginStackHQ/SIVA/releases/latest",
  softwareVersion: "0.1.0",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  publisher: {
    "@type": "Organization",
    name: "OriginStack",
    url: "https://originstack.co",
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <App />
    </>
  );
}
