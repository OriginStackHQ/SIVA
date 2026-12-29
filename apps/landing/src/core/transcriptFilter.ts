const BLOCKED_TAGS = ["[SCREEN]", "[SILENT]"] as const;
const BLOCKED_TAG_REGEX = /\[\s*(?:SCREEN|SILENT)\s*\]/gi;

export const SUPPORTED_LANGUAGES: ReadonlyArray<{ code: string; name: string; native: string }> = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "ja", name: "Japanese", native: "日本語" },
  { code: "ko", name: "Korean", native: "한국어" },
  { code: "zh", name: "Chinese", native: "中文" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "sv", name: "Swedish", native: "Svenska" },
  { code: "pl", name: "Polish", native: "Polski" },
  { code: "tr", name: "Turkish", native: "Türkçe" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia" },
  { code: "th", name: "Thai", native: "ไทย" },
];

export const FEATURED_LANGUAGES = SUPPORTED_LANGUAGES.slice(0, 10);

export function containsSilentMarker(raw: string): boolean {
  return /\[\s*SILENT\s*\]/i.test(raw);
}

export function containsScreenMarker(raw: string): boolean {
  return /\[\s*SCREEN\s*\]/i.test(raw);
}

export function sanitizeTranscriptText(
  raw: string,
  options: { isStreaming?: boolean } = {}
): string {
  if (!raw) return "";

  let cleaned = raw.replace(BLOCKED_TAG_REGEX, " ");

  if (options.isStreaming) {
    const lastOpenBracket = cleaned.lastIndexOf("[");
    if (lastOpenBracket !== -1 && lastOpenBracket >= cleaned.length - 9) {
      const tail = cleaned.slice(lastOpenBracket).toUpperCase();
      const matchesPrefix = BLOCKED_TAGS.some(
        (tag) => tag.startsWith(tail) && tail.length < tag.length
      );
      if (matchesPrefix) {
        cleaned = cleaned.slice(0, lastOpenBracket);
      }
    }
  }

  return cleaned.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

export function isSilentReply(raw: string): boolean {
  const sanitized = sanitizeTranscriptText(raw, { isStreaming: false });
  return containsSilentMarker(raw) && sanitized.length === 0;
}

export function formatLanguageLabel(language?: string | null): string | undefined {
  if (!language) return undefined;
  const normalized = language.trim();
  if (!normalized) return undefined;

  const knownMap: Record<string, string> = {
    en: "English",
    "en-us": "English",
    "en-gb": "English",
    "en-in": "English",
    hi: "Hindi",
    "hi-in": "Hindi",
    es: "Spanish",
    "es-es": "Spanish",
    "es-mx": "Spanish",
    fr: "French",
    "fr-fr": "French",
    de: "German",
    "de-de": "German",
    it: "Italian",
    pt: "Portuguese",
    "pt-br": "Portuguese",
    ja: "Japanese",
    ko: "Korean",
    zh: "Chinese",
    "zh-cn": "Chinese",
    "zh-tw": "Chinese",
    ar: "Arabic",
    ru: "Russian",
    mr: "Marathi",
    "mr-in": "Marathi",
    ta: "Tamil",
    "ta-in": "Tamil",
    te: "Telugu",
    "te-in": "Telugu",
    bn: "Bengali",
    "bn-in": "Bengali",
    gu: "Gujarati",
    "gu-in": "Gujarati",
    kn: "Kannada",
    "kn-in": "Kannada",
    ml: "Malayalam",
    "ml-in": "Malayalam",
    pa: "Punjabi",
    "pa-in": "Punjabi",
    nl: "Dutch",
    sv: "Swedish",
    pl: "Polish",
    tr: "Turkish",
    vi: "Vietnamese",
    id: "Indonesian",
    th: "Thai",
  };

  const mapped = knownMap[normalized.toLowerCase()];
  if (mapped) return mapped;

  if (normalized.length > 3) {
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }
  return normalized.toUpperCase();
}
