import { useCallback, useEffect, useMemo, useState } from "react";

import { magazineCopy, type MagazineCopyKey } from "@/lib/magazine-copy";
import type { MagazineLocale } from "@/lib/magazine-types";

const LANGUAGE_KEY = "tourism-today-language";

export function useMagazineLocale() {
  const [locale, setLocaleState] = useState<MagazineLocale>("ar");

  useEffect(() => {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    const systemLocale = navigator.language.toLowerCase().startsWith("ar") ? "ar" : "en";
    setLocaleState(saved === "ar" || saved === "en" ? saved : systemLocale);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback((nextLocale: MagazineLocale) => {
    window.localStorage.setItem(LANGUAGE_KEY, nextLocale);
    setLocaleState(nextLocale);
  }, []);

  const t = useCallback((key: MagazineCopyKey) => magazineCopy[locale][key], [locale]);
  const copy = useMemo(() => magazineCopy[locale], [locale]);

  return { locale, dir: locale === "ar" ? "rtl" : "ltr", setLocale, t, copy };
}