export type ScriptType = "latin" | "indic";

export interface SivaLanguageSample {
  code: string;
  englishName: string;
  nativeName: string;
  script: ScriptType;
  sampleQuestion: string;
  sampleAnswer: string;
  /** Draft translation — must be reviewed by a native speaker before public launch. */
  needsNativeReview: boolean;
}

/**
 * Exact 10 supported languages required by the SIVA product brief.
 * Indian-script sample lines are drafts flagged for native-speaker review.
 */
export const SIVA_LANGUAGES: readonly SivaLanguageSample[] = [
  {
    code: "en",
    englishName: "English",
    nativeName: "English",
    script: "latin",
    sampleQuestion: "How do I save this as PDF?",
    sampleAnswer: "Open the File menu, top left.",
    needsNativeReview: false,
  },
  {
    code: "hi",
    englishName: "Hindi",
    nativeName: "हिन्दी",
    script: "indic",
    sampleQuestion: "इसे PDF में कैसे सेव करूँ?",
    sampleAnswer: "ऊपर बाएँ File मेनू खोलें।",
    needsNativeReview: true,
  },
  {
    code: "bn",
    englishName: "Bengali",
    nativeName: "বাংলা",
    script: "indic",
    sampleQuestion: "এটি PDF হিসেবে কীভাবে সেভ করব?",
    sampleAnswer: "উপরে বাঁদিকে File মেনু খুলুন।",
    needsNativeReview: true,
  },
  {
    code: "gu",
    englishName: "Gujarati",
    nativeName: "ગુજરાતી",
    script: "indic",
    sampleQuestion: "આને PDF તરીકે કેવી રીતે સેવ કરું?",
    sampleAnswer: "ઉપર ડાબી બાજુ File મેનૂ ખોલો.",
    needsNativeReview: true,
  },
  {
    code: "kn",
    englishName: "Kannada",
    nativeName: "ಕನ್ನಡ",
    script: "indic",
    sampleQuestion: "ಇದನ್ನು PDF ಆಗಿ ಹೇಗೆ ಸೇವ್ ಮಾಡಲಿ?",
    sampleAnswer: "ಮೇಲೆ ಎಡಭಾಗದ File ಮೆನು ತೆರೆಯಿರಿ.",
    needsNativeReview: true,
  },
  {
    code: "ml",
    englishName: "Malayalam",
    nativeName: "മലയാളം",
    script: "indic",
    sampleQuestion: "ഇത് PDF ആയി എങ്ങനെ സേവ് ചെയ്യാം?",
    sampleAnswer: "മുകളിൽ ഇടതുവശത്തെ File മെനു തുറക്കുക.",
    needsNativeReview: true,
  },
  {
    code: "mr",
    englishName: "Marathi",
    nativeName: "मराठी",
    script: "indic",
    sampleQuestion: "हे PDF म्हणून कसे सेव्ह करू?",
    sampleAnswer: "वर डावीकडचा File मेनू उघडा.",
    needsNativeReview: true,
  },
  {
    code: "pa",
    englishName: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    script: "indic",
    sampleQuestion: "ਇਸਨੂੰ PDF ਵਜੋਂ ਕਿਵੇਂ ਸੇਵ ਕਰਾਂ?",
    sampleAnswer: "ਉੱਪਰ ਖੱਬੇ ਪਾਸੇ File ਮੀਨੂ ਖੋਲ੍ਹੋ।",
    needsNativeReview: true,
  },
  {
    code: "ta",
    englishName: "Tamil",
    nativeName: "தமிழ்",
    script: "indic",
    sampleQuestion: "இதை PDF ஆக எப்படி சேமிப்பது?",
    sampleAnswer: "மேலே இடதுபுறம் உள்ள File மெனுவை திறக்கவும்.",
    needsNativeReview: true,
  },
  {
    code: "te",
    englishName: "Telugu",
    nativeName: "తెలుగు",
    script: "indic",
    sampleQuestion: "దీన్ని PDF గా ఎలా సేవ్ చేయాలి?",
    sampleAnswer: "పై ఎడమవైపు ఉన్న File మెనూ తెరవండి.",
    needsNativeReview: true,
  },
] as const;

/**
 * Splits text for typing reveal:
 * - Latin scripts reveal character by character.
 * - Indian scripts reveal word by word so conjuncts and vowel signs never split mid-glyph.
 */
export function splitRevealUnits(text: string, script: ScriptType): string[] {
  if (!text) return [];
  if (script === "indic") {
    return text
      .split(/(\s+)/)
      .filter((part) => part.length > 0);
  }
  return Array.from(text);
}

export function getLanguageByCode(code: string): SivaLanguageSample {
  return SIVA_LANGUAGES.find((lang) => lang.code === code) ?? SIVA_LANGUAGES[0];
}
