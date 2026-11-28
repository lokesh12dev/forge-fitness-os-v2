export type SupportedLocale = "en" | "hi" | "ta";

export const CORE_STRINGS = {
  en: {
    today: "Today",
    train: "Train",
    eat: "Eat",
    progress: "Progress",
    you: "You",
    start: "Start",
    done: "Done",
    add: "Add",
    save: "Save",
    coach: "Coach",
    formCheck: "Form Check",
    privacyFormCheck: "Runs on this device. Nothing uploaded.",
    generalGuidanceDisclaimer: "General guidance, not medical advice.",
  },
  hi: {
    today: "आज",
    train: "ट्रेनिंग",
    eat: "भोजन",
    progress: "प्रगति",
    you: "आप",
    start: "शुरू करें",
    done: "पूर्ण",
    add: "जोड़ें",
    save: "सहेजें",
    coach: "कोच",
    formCheck: "फॉर्म जांच",
    privacyFormCheck: "यह आपके डिवाइस पर चलता है। कुछ भी अपलोड नहीं होता।",
    generalGuidanceDisclaimer: "सामान्य मार्गदर्शन, चिकित्सीय सलाह नहीं।",
  },
  ta: {
    today: "இன்று",
    train: "பயிற்சி",
    eat: "உணவு",
    progress: "முன்னேற்றம்",
    you: "நீங்கள்",
    start: "தொடங்கு",
    done: "முடிந்தது",
    add: "சேர்",
    save: "சேமி",
    coach: "பயிற்சியாளர்",
    formCheck: "உடற்பயிற்சி சரிபார்ப்பு",
    privacyFormCheck: "உங்கள் சாதனத்தில் இயங்குகிறது. எதுவும் பதிவேற்றப்படாது.",
    generalGuidanceDisclaimer: "பொது வழிகாட்டுதல், மருத்துவ ஆலோசனை அல்ல.",
  },
} as const;

export type StringKey = keyof typeof CORE_STRINGS.en;

export function t(key: StringKey, locale: SupportedLocale = "en"): string {
  return CORE_STRINGS[locale]?.[key] ?? CORE_STRINGS.en[key];
}

export function formatNumber(value: number, locale: SupportedLocale = "en"): string {
  const intlLocale = locale === "hi" ? "hi-IN" : locale === "ta" ? "ta-IN" : "en-IN";
  return new Intl.NumberFormat(intlLocale).format(value);
}
