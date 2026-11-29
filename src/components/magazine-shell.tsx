import { Link } from "@tanstack/react-router";
import { ArrowUpLeft, ArrowUpRight, Globe2, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import type { MagazineSettings, PublicStory } from "@/lib/magazine-types";

const NAV = [
  { hash: "stories", ar: "القصص", en: "Stories" },
  { hash: "destinations", ar: "الوجهات", en: "Destinations" },
  { hash: "writers", ar: "الكتّاب", en: "Writers" },
] as const;

function BrandLogo({ settings, className }: { settings: MagazineSettings; className: string }) {
  const { locale } = useMagazineLocale();
  const name = locale === "ar" ? settings.nameAr : settings.nameEn;
  // The logo can be replaced from the studio; the supplied logo is the default.
  return <img src={settings.logoUrl ?? "/brand/logo.png"} alt={name} className={className} />;
}

export function MagazineHeader({ settings }: { settings: MagazineSettings }) {
  const { locale, dir, setLocale, tr, t } = useMagazineLocale();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const name = locale === "ar" ? settings.nameAr : settings.nameEn;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6" dir={dir}>
      <div
        className={`mx-auto flex max-w-[1320px] items-center gap-2 rounded-[1.75rem] border px-3 py-1.5 backdrop-blur-xl transition-all duration-300 sm:px-5 ${
          scrolled ? "border-border bg-card/90 shadow-lg shadow-editorial-ink/5" : "border-transparent bg-card/70"
        }`}
      >
        <Link to="/" aria-label={name} className="flex shrink-0 items-center">
          <BrandLogo settings={settings} className="h-14 w-auto max-w-[220px] object-contain sm:h-16" />
        </Link>

        <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label={tr("التنقل الرئيسي", "Main navigation")}>
          {NAV.map((item) => (
            <Link
              key={item.hash}
              to="/"
              hash={item.hash}
              className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-editorial-teal/15 hover:text-foreground"
            >
              {locale === "ar" ? item.ar : item.en}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("languageLabel")}
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            className="gap-1.5 rounded-full px-3"
          >
            <Globe2 aria-hidden="true" />
            <span>{locale === "ar" ? "EN" : "عربي"}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full md:hidden"
            aria-expanded={open}
            aria-label={open ? tr("إغلاق القائمة", "Close menu") : tr("فتح القائمة", "Open menu")}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {open ? (
        <nav className="page-enter mx-auto mt-2 grid max-w-[1320px] gap-1 rounded-3xl border border-border bg-card/95 p-2 shadow-lg backdrop-blur-xl md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.hash}
              to="/"
              hash={item.hash}
              onClick={() => setOpen(false)}
              className="rounded-2xl px-4 py-3 text-base text-foreground transition-colors hover:bg-editorial-teal/15"
            >
              {locale === "ar" ? item.ar : item.en}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

export function MagazineFooter({ settings }: { settings: MagazineSettings }) {
  const { locale, dir, t, tr } = useMagazineLocale();
  const name = locale === "ar" ? settings.nameAr : settings.nameEn;

  return (
    <footer className="px-3 pb-3 pt-16 sm:px-6" dir={dir}>
      <div className="mx-auto max-w-[1320px] rounded-[2rem] bg-editorial-ink px-6 py-10 text-editorial-on-ink sm:px-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.2fr)_auto] md:items-end">
          <div>
            <Link to="/" aria-label={name} className="inline-flex rounded-2xl bg-[#FAF9FB] p-2">
              <BrandLogo settings={settings} className="h-16 w-auto max-w-[220px] object-contain" />
            </Link>
            <p className="mt-5 max-w-md text-sm leading-7 text-editorial-on-ink/70">{t("footerLine")}</p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm" aria-label={tr("روابط التذييل", "Footer links")}>
            {NAV.map((item) => (
              <Link
                key={item.hash}
                to="/"
                hash={item.hash}
                className="inline-flex items-center gap-1.5 text-editorial-on-ink/80 transition-colors hover:text-editorial-teal"
              >
                {locale === "ar" ? item.ar : item.en}
                {locale === "ar" ? <ArrowUpLeft aria-hidden="true" className="h-3.5 w-3.5" /> : <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-10 border-t border-editorial-on-ink/15 pt-5 text-xs text-editorial-on-ink/55">
          © {new Date().getFullYear()} {name}
        </p>
      </div>
    </footer>
  );
}

export function MagazineStoryCard({
  story,
  locale,
  variant = "card",
}: {
  story: PublicStory;
  locale: "ar" | "en";
  variant?: "card" | "lead";
}) {
  const title = locale === "ar" ? story.titleAr : story.titleEn;
  const excerpt = locale === "ar" ? story.excerptAr : story.excerptEn;
  const category = locale === "ar" ? story.categoryAr : story.categoryEn;
  const image = story.coverUrl ?? "/misfat-cover.jpg";
  const alt = locale === "ar" ? story.coverAltAr : story.coverAltEn;
  const minutes = `${story.readingMinutes} ${locale === "ar" ? "دقائق" : "min read"}`;

  if (variant === "lead") {
    return (
      <article className="card-lift group relative min-h-[420px] overflow-hidden rounded-[2rem] bg-editorial-ink text-editorial-on-ink sm:min-h-[520px]">
        <img src={image} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-editorial-ink/90 via-editorial-ink/30 to-transparent" />
        <div className="relative z-10 flex h-full min-h-[420px] flex-col justify-end gap-3 p-6 sm:min-h-[520px] sm:p-10">
          <span className="w-fit rounded-full bg-editorial-on-ink/15 px-3 py-1 text-xs font-medium backdrop-blur-md">{category}</span>
          <h3 className="max-w-2xl font-display text-3xl leading-tight sm:text-4xl">
            <Link to="/stories/$slug" params={{ slug: story.slug }} className="after:absolute after:inset-0">
              {title}
            </Link>
          </h3>
          <p className="line-clamp-2 max-w-xl text-sm leading-7 text-editorial-on-ink/80">{excerpt}</p>
          <p className="text-xs text-editorial-on-ink/70">
            {story.author.fullName} · {minutes}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="card-lift group relative min-w-0 rounded-[1.75rem] bg-card p-2.5 pb-5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.35rem] bg-muted">
        <img src={image} alt={alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-105" />
        <span className="absolute start-3 top-3 max-w-[calc(100%-24px)] truncate rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-sm">{category}</span>
      </div>
      <div className="px-3 pt-4">
        <h3 className="font-display text-xl leading-snug text-foreground sm:text-[1.35rem]">
          <Link to="/stories/$slug" params={{ slug: story.slug }} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-7 text-muted-foreground">{excerpt}</p>
        <p className="mt-4 truncate text-xs text-muted-foreground">
          {story.author.fullName} · {minutes}
        </p>
      </div>
    </article>
  );
}
