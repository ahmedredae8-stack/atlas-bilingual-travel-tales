import { useCallback, useEffect, useRef, useState } from "react";

import { useMagazineLocale } from "@/hooks/use-magazine-locale";

const INTRO_KEY = "tourism-today-intro-v2";
const MAX_MS = 8200;

// Logo opening: shown once on the first visit, skippable, and skipped entirely
// for readers who ask their device for reduced motion.
export function IntroSplash() {
  const { tr } = useMagazineLocale();
  const [phase, setPhase] = useState<"off" | "on" | "out">("off");
  const timers = useRef<number[]>([]);

  const finish = useCallback(() => {
    try {
      window.localStorage.setItem(INTRO_KEY, "seen");
    } catch {
      // ignore blocked storage
    }
    setPhase((current) => (current === "on" ? "out" : current));
    timers.current.push(window.setTimeout(() => setPhase("off"), 900));
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.localStorage.getItem(INTRO_KEY) === "seen";
    } catch {
      seen = false;
    }
    if (seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        window.localStorage.setItem(INTRO_KEY, "seen");
      } catch {
        // ignore blocked storage
      }
      return;
    }
    setPhase("on");
    timers.current.push(window.setTimeout(finish, MAX_MS));
    const pending = timers.current;
    return () => pending.forEach((id) => window.clearTimeout(id));
  }, [finish]);

  if (phase === "off") return null;

  return (
    <div
      role="dialog"
      aria-label={tr("مقدمة الشعار", "Logo introduction")}
      className={`intro-splash fixed inset-0 z-[100] grid place-items-center bg-[#FAF9FB] ${phase === "out" ? "intro-splash-out" : ""}`}
    >
      <video
        className="intro-video w-[min(86vmin,560px)]"
        src="/brand/logo-intro.mp4"
        poster="/brand/logo-intro-poster.jpg"
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-label={tr("شعار السياحة اليوم", "Tourism Today logo")}
        onEnded={finish}
        onError={finish}
      />
      <button
        type="button"
        onClick={finish}
        className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] end-6 rounded-full border border-editorial-ink/40 px-5 py-2 text-sm font-medium text-editorial-ink transition-colors hover:bg-editorial-ink hover:text-editorial-on-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-editorial-teal-deep"
      >
        {tr("تخطّي المقدمة", "Skip intro")}
      </button>
    </div>
  );
}
