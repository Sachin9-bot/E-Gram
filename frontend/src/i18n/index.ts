import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import ta from "./ta.json";

const STORAGE_KEY = "egram_lang";

function getInitialLanguage(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "ta") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return "en";
}

function syncDocumentLang(lang: string): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
  }
}

const initialLang = getInitialLanguage();
syncDocumentLang(initialLang);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
  },
  lng: initialLang,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export function toggleLanguage(): void {
  const next = i18n.language === "ta" ? "en" : "ta";
  i18n.changeLanguage(next);
  syncDocumentLang(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage access errors.
  }
}

export default i18n;
