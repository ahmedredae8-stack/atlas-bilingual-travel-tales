import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { magazineCopy, type MagazineCopyKey } from "@/lib/magazine-copy";
import type { MagazineLocale } from "@/lib/magazine-types";

const LANGUAGE_KEY = "tourism-today-language";

// One shared store: every component that calls the hook sees the same language,
// so pressing the language button in the header updates the whole page at once.
let current: MagazineLocale = "ar";
let initialized = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function detectLocale(): MagazineLocale {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    if (saved === "ar" || saved === "en") return saved;
  } catch {
    // storage can be blocked; fall back to the device language
  }
  return navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
}

function initLocale() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  const next = detectLocale();
  if (next !== current) {
    current = next;
    emit();
  }
}

export function useMagazineLocale() {
  const locale = useSyncExternalStore(subscribe, () => current, () => "ar" as MagazineLocale);

  useEffect(() => {
    initLocale();
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback((next: MagazineLocale) => {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // ignore blocked storage
    }
    current = next;
    emit();
  }, []);

  const t = useCallback((key: MagazineCopyKey) => magazineCopy[locale][key], [locale]);
  const tr = useCallback((ar: string, en: string) => (locale === "ar" ? ar : en), [locale]);
  const copy = useMemo(() => magazineCopy[locale], [locale]);

  return { locale, dir: locale === "ar" ? "rtl" : "ltr", setLocale, t, tr, copy } as const;
}
