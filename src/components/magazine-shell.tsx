import { Link } from "@tanstack/react-router";
import { ArrowUpLeft, Compass, Globe2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMagazineAuth } from "@/lib/magazine-auth";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import type { MagazineSettings, PublicStory } from "@/lib/magazine-types";

export function MagazineHeader({ settings }: { settings: MagazineSettings }) {
  const { locale, dir, setLocale, t } = useMagazineLocale();
  const { user, ready } = useMagazineAuth();
  const magazineName = locale === "ar" ? settings.nameAr : settings.nameEn;

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-md" dir={dir}>
      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 sm:px-8 sm:py-4">
        <Link to="/" aria-label={magazineName} className="flex min-w-0 items-center gap-3">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-sm object-contain" />
          ) : (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground">
              <Compass aria-hidden="true" className="h-6 w-6" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold leading-tight text-foreground sm:text-xl">{magazineName}</span>
            <span className="block truncate text-[10px] font-semibold uppercase text-muted-foreground">
              {locale === "ar" ? "مجلة سفر مستقلة" : "Independent travel journal"}
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t("languageLabel")}
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            className="gap-1.5 px-2 sm:px-3"
          >
            <Globe2 aria-hidden="true" />
            <span>{locale === "ar" ? "EN" : "عربي"}</span>
          </Button>
          <Button asChild variant={user ? "default" : "outline"} size="sm" className="px-2.5 sm:px-4">
            <Link to="/studio">
              <span className="hidden sm:inline">{ready && user ? (locale === "ar" ? "مساحتي" : "My desk") : t("navEditorialDesk")}</span>
              <span className="sm:hidden">{ready && user ? (locale === "ar" ? "دخولي" : "Desk") : (locale === "ar" ? "تحرير" : "Studio")}</span>
              <ArrowUpLeft aria-hidden="true" className="hidden sm:inline" />
            </Link>
          </Button>
        </div>

        <nav className="col-span-2 -mx-4 mt-2 flex min-w-0 gap-6 overflow-x-auto border-t border-border/70 px-4 pt-3 text-sm text-muted-foreground sm:mx-0 sm:gap-8 sm:px-0" aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
          <Link to="/" hash="stories" className="shrink-0 transition-colors hover:text-primary">{t("navStories")}</Link>
          <Link to="/" hash="destinations" className="shrink-0 transition-colors hover:text-primary">{t("navDestinations")}</Link>
          <Link to="/" hash="writers" className="shrink-0 transition-colors hover:text-primary">{t("navWriters")}</Link>
          <span className="ms-auto hidden shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-normal text-editorial-coral sm:flex">
            {locale === "ar" ? "العدد الرقمي · 2026" : "The digital issue · 2026"}
          </span>
        </nav>
      </div>
    </header>
  );
}

export function MagazineFooter({ settings }: { settings: MagazineSettings }) {
  const { locale, dir, t } = useMagazineLocale();
  const name = locale === "ar" ? settings.nameAr : settings.nameEn;

  return (
    <footer className="bg-editorial-ink text-editorial-on-ink" dir={dir}>
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:px-8 sm:py-14">
        <div>
          <Link to="/" className="inline-flex items-center gap-3 text-editorial-on-ink">
            <span className="grid h-10 w-10 place-items-center rounded-sm bg-editorial-coral text-accent-foreground"><Compass aria-hidden="true" className="h-5 w-5" /></span>
            <span className="font-display text-3xl">{name}</span>
          </Link>
          <p className="mt-3 max-w-lg text-sm leading-7 text-editorial-on-ink/75">{t("footerLine")}</p>
        </div>
        <Link to="/studio" className="inline-flex items-center gap-2 text-sm text-editorial-on-ink/80 transition-colors hover:text-editorial-on-ink">
          {t("navEditorialDesk")}<ArrowUpLeft aria-hidden="true" className="h-4 w-4" />
        </Link>
        <p className="border-t border-editorial-on-ink/15 pt-4 text-xs text-editorial-on-ink/55 sm:col-span-2">
          © {new Date().getFullYear()} {name}
        </p>
      </div>
    </footer>
  );
}

export function MagazineStoryCard({ story, locale, featured = false }: { story: PublicStory; locale: "ar" | "en"; featured?: boolean }) {
  const title = locale === "ar" ? story.titleAr : story.titleEn;
  const excerpt = locale === "ar" ? story.excerptAr : story.excerptEn;
  const category = locale === "ar" ? story.categoryAr : story.categoryEn;
  const image = story.coverUrl ?? "/misfat-cover.jpg";
  const alt = locale === "ar" ? story.coverAltAr : story.coverAltEn;

  return (
    <article className="group min-w-0">
      <Link to="/stories/$slug" params={{ slug: story.slug }} className="block overflow-hidden rounded-sm bg-muted">
        <div className={`relative overflow-hidden ${featured ? "aspect-[5/4]" : "aspect-[4/3]"}`}>
          <img src={image} alt={alt} loading="lazy" className="editorial-image h-full w-full object-cover" />
          <span className="absolute start-3 top-3 max-w-[calc(100%-24px)] truncate rounded-sm bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground backdrop-blur-sm">{category}</span>
        </div>
      </Link>
      <div className="pt-4">
        <p className="text-[11px] font-semibold uppercase text-editorial-coral">{locale === "ar" ? "من دفتر الطريق" : "From the road journal"}</p>
        <h3 className={`mt-2 font-display leading-tight text-foreground ${featured ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}>
          <Link to="/stories/$slug" params={{ slug: story.slug }} className="transition-colors group-hover:text-primary">{title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-7 text-muted-foreground">{excerpt}</p>
        <div className="mt-4 flex min-w-0 items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
          <Link to="/writers/$writerId" params={{ writerId: story.author.id }} className="min-w-0 truncate hover:text-primary">{story.author.fullName}</Link>
          <span className="shrink-0">{story.readingMinutes} {tForRead(locale)}</span>
        </div>
      </div>
    </article>
  );
}

function tForRead(locale: "ar" | "en") {
  return locale === "ar" ? "دقائق" : "min read";
}