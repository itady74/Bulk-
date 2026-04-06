import type { Language } from "./types";

// In-extension i18n that works both in content scripts and popup
// Falls back to chrome.i18n when available, otherwise uses bundled messages

import enMessages from "../_locales/en/messages.json";
import arMessages from "../_locales/ar/messages.json";

const messages: Record<Language, Record<string, { message: string }>> = {
  en: enMessages,
  ar: arMessages,
};

let currentLang: Language = "en";

export const setLanguage = (lang: Language): void => {
  currentLang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = lang;
};

export const getLanguage = (): Language => currentLang;

export const t = (key: string): string => {
  const entry = messages[currentLang]?.[key];
  if (entry) return entry.message;

  // Fallback to English
  const fallback = messages.en?.[key];
  if (fallback) return fallback.message;

  // Last resort: chrome.i18n
  if (typeof chrome !== "undefined" && chrome.i18n) {
    return chrome.i18n.getMessage(key) || key;
  }

  return key;
};

export const initLanguage = async (): Promise<void> => {
  try {
    const result = await chrome.storage.local.get("bulkplus_lang");
    const lang = result.bulkplus_lang as Language;
    if (lang === "en" || lang === "ar") {
      setLanguage(lang);
    }
  } catch {
    // Default to English
  }
};

export const saveLanguage = async (lang: Language): Promise<void> => {
  setLanguage(lang);
  try {
    await chrome.storage.local.set({ bulkplus_lang: lang });
  } catch {
    // Ignore storage errors in non-extension context
  }
};
