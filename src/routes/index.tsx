import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpLeft, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagazineFooter, MagazineHeader, MagazineStoryCard } from "@/components/magazine-shell";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import { getMagazinePublication } from "@/lib/magazine.functions";
import { fallbackPublication } from "@/lib/magazine-content";
import type { MagazinePublication, PublicStory } from "@/lib/magazine-types";

export const Route = createFileRoute("/")({
  loader: async (): Promise<MagazinePublication> => {
    try {
      const publication = await getMagazinePublication();
      return publication.stories.length > 0 ? publication : fallbackPublication;
    } catch {
      return fallbackPublication;
    }
  },
  head: ({ loaderData }) => {
    const publication = loaderData ?? fallbackPublication;
    const featured = publication.stories.find((story) => story.featured) ?? publication.stories[0];
    const title = `${publication.settings.nameAr} — حكايات سفر ووجهات`;
    const description = featured?.excerptAr || publication.settings.taglineAr;
    const image = featured?.coverUrl;
    const meta = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (image?.startsWith("https://")) {
      meta.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
    }
    return { meta };
  },
  component: Index,
});

function Index() {
  const publication = Route.useLoaderData();
  const { locale, dir, t } = useMagazineLocale();
  const stories = publication.stories;
  const featured = stories.find((story) => story.featured) ?? stories[0];
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const filteredStories = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(locale);
    return stories.filter((story) => {
      const category = locale === "ar" ? story.categoryAr : story.categoryEn;
      const matchesCategory = !selectedCategory || category === selectedCategory;
      const matchesSearch = !term || [story.titleAr, story.titleEn, story.excerptAr, story.excerptEn, story.categoryAr, story.categoryEn]
        .some((value) => value.toLocaleLowerCase(locale).includes(term));
      return matchesCategory && matchesSearch;
    });
  }, [locale, search, selectedCategory, stories]);
  const categories = [...new Set(stories.map((story) => locale === "ar" ? story.categoryAr : story.categoryEn))];
  const writers = [...new Map(stories.map((story) => [story.author.id, story.author])).values()];

  return (
    <main className="min-h-screen bg-background text-foreground" dir={dir}>
      <MagazineHeader settings={publication.settings} />
      <IntroCurtain locale={locale} />

      {featured ? (
        <section className="overflow-hidden bg-editorial-ink text-editorial-on-ink">
          <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-5 sm:px-8 sm:py-8 md:min-h-[610px] md:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] md:items-stretch">
            <div className="flex min-w-0 flex-col justify-center py-5 md:py-12">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase text-editorial-sun">
                <Sparkles aria-hidden="true" className="h-4 w-4" />
                {locale === "ar" ? "مجلة تفتح لك العالم" : "A magazine for the way out there"}
              </p>
              <h1 className="mt-4 max-w-3xl break-words font-display text-5xl leading-[1.05] text-editorial-on-ink sm:text-6xl md:text-7xl">
                {locale === "ar" ? publication.settings.nameAr : publication.settings.nameEn}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-8 text-editorial-on-ink/75 sm:text-lg">
                {locale === "ar" ? publication.settings.taglineAr : publication.settings.taglineEn}
              </p>
              <div className="my-6 h-px w-full max-w-md bg-editorial-on-ink/20" />
              <p className="text-[11px] font-semibold uppercase tracking-normal text-editorial-coral">{t("coverLabel")}</p>
              <h2 className="mt-2 max-w-2xl break-words font-display text-3xl leading-tight text-editorial-on-ink sm:text-4xl">
                {locale === "ar" ? featured.titleAr : featured.titleEn}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-editorial-on-ink/75 sm:text-base">
                {locale === "ar" ? featured.excerptAr : featured.excerptEn}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Button asChild size="lg" className="rounded-sm bg-editorial-sun text-editorial-ink hover:bg-editorial-sun/90">
                  <Link to="/stories/$slug" params={{ slug: featured.slug }}>
                    {t("readStory")}<ArrowUpLeft aria-hidden="true" />
                  </Link>
                </Button>
                <Link to="/" hash="stories" className="inline-flex items-center gap-2 text-sm text-editorial-on-ink/80 transition-colors hover:text-editorial-on-ink">
                  {t("exploreStories")}<ArrowDown aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <figure className="relative min-h-[300px] overflow-hidden rounded-sm bg-muted md:min-h-[540px]">
              <img
                src={featured.coverUrl ?? "/misfat-cover.jpg"}
                alt={locale === "ar" ? featured.coverAltAr : featured.coverAltEn}
                fetchPriority="high"
                className="editorial-image absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-editorial-ink/75 via-transparent to-editorial-ink/10" />
              <figcaption className="absolute inset-x-4 bottom-4 flex min-w-0 items-end justify-between gap-3 text-editorial-on-ink sm:inset-x-6 sm:bottom-6">
                <span className="min-w-0 truncate text-sm font-medium">{locale === "ar" ? featured.categoryAr : featured.categoryEn}</span>
                <span className="shrink-0 rounded-sm border border-editorial-on-ink/40 px-3 py-1 text-[11px] uppercase">{locale === "ar" ? "العدد 01 · 2026" : "Issue 01 · 2026"}</span>
              </figcaption>
            </figure>
          </div>
        </section>
      ) : null}

      <section id="stories" className="scroll-mt-32 border-b border-border bg-background">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
          <div className="grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(250px,0.55fr)] md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase text-editorial-coral">{t("latestStories")}</p>
              <h2 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">{t("latestStories")}</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{t("latestStoriesSubtitle")}</p>
            </div>
            <div className="relative">
              <Search aria-hidden="true" className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground ${locale === "ar" ? "right-3" : "left-3"}`} />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className={`${locale === "ar" ? "pr-10" : "pl-10"} h-11 rounded-sm bg-card`}
              />
            </div>
          </div>

          <div className="mt-7 flex min-w-0 gap-2 overflow-x-auto pb-2">
            <Button type="button" size="sm" variant={!selectedCategory ? "default" : "outline"} className="shrink-0 rounded-sm" onClick={() => setSelectedCategory("")}>{t("allStories")}</Button>
            {categories.map((category) => (
              <Button key={category} type="button" size="sm" variant={selectedCategory === category ? "default" : "outline"} className="shrink-0 rounded-sm" onClick={() => setSelectedCategory(category)}>{category}</Button>
            ))}
          </div>

          {filteredStories.length > 0 ? (
            <div className="mt-7 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStories.map((story, index) => <MagazineStoryCard key={story.id} story={story} locale={locale} featured={index === 0} />)}
            </div>
          ) : (
            <p className="mt-10 border-y border-border py-8 text-center text-sm text-muted-foreground">{t("noResults")}</p>
          )}
        </div>
      </section>

      <section id="destinations" className="scroll-mt-28 bg-secondary/70">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-8 sm:py-20 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase text-editorial-coral">{t("fieldNote")}</p>
            <h2 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">{t("allDestinations")}</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">{t("heroSubline")}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {destinationTiles(stories, locale).map((tile) => (
              <Link key={tile.label} to="/" hash="stories" className="group relative min-h-32 overflow-hidden rounded-sm bg-muted sm:min-h-44">
                <img src={tile.image} alt={tile.label} loading="lazy" className="editorial-image absolute inset-0 h-full w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-editorial-ink/85 via-editorial-ink/10 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 truncate font-display text-xl text-editorial-on-ink sm:text-2xl">{tile.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="writers" className="scroll-mt-28 bg-background">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase text-editorial-coral">{t("writers")}</p>
              <h2 className="mt-2 font-display text-4xl text-foreground sm:text-5xl">{t("writers")}</h2>
            </div>
            <p className="max-w-lg text-sm leading-7 text-muted-foreground">{t("writersSubtitle")}</p>
          </div>
          <div className="mt-8 grid gap-5 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-3">
            {writers.map((writer) => (
              <Link key={writer.id} to="/writers/$writerId" params={{ writerId: writer.id }} className="group grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-4 border-b border-border pb-5">
                {writer.avatarUrl ? (
                  <img src={writer.avatarUrl} alt="" className="h-[52px] w-[52px] rounded-full object-cover" loading="lazy" />
                ) : (
                  <span className="grid h-[52px] w-[52px] place-items-center rounded-full bg-editorial-sky/20 font-display text-2xl text-primary">{writer.fullName.slice(0, 1)}</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-foreground group-hover:text-primary">{writer.fullName}</span>
                  <span className="mt-1 block line-clamp-2 text-xs leading-5 text-muted-foreground">{writer.bio || t("authorBioFallback")}</span>
                </span>
                <ArrowUpLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-editorial-ink text-editorial-on-ink">
        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-12 sm:px-8 sm:py-16 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
          <span className="font-display text-7xl leading-none text-editorial-sun">“</span>
          <div>
            <p className="max-w-4xl font-display text-2xl leading-relaxed sm:text-3xl">{t("fieldQuote")}</p>
            <p className="mt-4 text-xs font-semibold uppercase text-editorial-coral">{t("noteBy")}</p>
          </div>
        </div>
      </section>
      <MagazineFooter settings={publication.settings} />
    </main>
  );
}

function destinationTiles(stories: PublicStory[], locale: "ar" | "en") {
  const unique = [...new Map(stories.map((story) => [story.categoryAr, story])).values()].slice(0, 4);
  const images = ["/misfat-cover.jpg", "/alula-canyon.jpg", "/jeddah-balad.jpg", "/farasan-sea.jpg"];
  return unique.map((story, index) => ({
    label: locale === "ar" ? story.categoryAr : story.categoryEn,
    image: story.coverUrl ?? images[index] ?? "/misfat-cover.jpg",
  }));
}

function IntroCurtain({ locale }: { locale: "ar" | "en" }) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem("tourism-today-intro") === "seen") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.sessionStorage.setItem("tourism-today-intro", "seen");
      return;
    }

    setVisible(true);
    const closeTimer = window.setTimeout(() => setClosing(true), 1450);
    const hideTimer = window.setTimeout(() => {
      window.sessionStorage.setItem("tourism-today-intro", "seen");
      setVisible(false);
    }, 1900);
    return () => {
      window.clearTimeout(closeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;
  return (
    <div className={`fixed inset-0 z-50 grid place-items-center bg-primary px-6 text-primary-foreground ${closing ? "intro-dismiss" : ""}`} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="intro-rise flex max-w-xl flex-col items-center text-center">
        <svg aria-hidden="true" viewBox="0 0 300 50" className="mb-8 h-10 w-56 text-editorial-sun">
          <path d="M4 35 C60 35, 40 8, 92 14 S151 48, 202 20 S255 8, 296 17" fill="none" stroke="currentColor" strokeWidth="2" className="intro-route" />
          <circle cx="296" cy="17" r="4" fill="currentColor" />
        </svg>
        <p className="text-xs font-semibold uppercase text-editorial-sun">{locale === "ar" ? "العدد الرقمي · 2026" : "The digital issue · 2026"}</p>
        <p className="mt-4 font-display text-5xl leading-tight sm:text-6xl">{locale === "ar" ? "العالم أوسع من الطريق المعتاد" : "The world is wider than the usual road"}</p>
        <p className="mt-5 text-sm text-primary-foreground/80">{locale === "ar" ? "السياحة اليوم" : "Tourism Today"}</p>
      </div>
      <Button variant="ghost" size="sm" className="absolute bottom-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => {
        window.sessionStorage.setItem("tourism-today-intro", "seen");
        setClosing(true);
        window.setTimeout(() => setVisible(false), 430);
      }}>{locale === "ar" ? "تخطّي" : "Skip"}</Button>
    </div>
  );
}
