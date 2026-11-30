import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpLeft, ArrowUpRight, Search } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagazineFooter, MagazineHeader, MagazineStoryCard } from "@/components/magazine-shell";
import { Reveal } from "@/components/reveal";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import { getMagazinePublication } from "@/lib/magazine.functions";
import { fallbackPublication } from "@/lib/magazine-content";
import type { MagazinePublication } from "@/lib/magazine-types";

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
    const title = `${publication.settings.nameAr} — حكايات سفر ووجهات استثنائية`;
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

function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-4xl leading-tight text-foreground sm:text-5xl">{title}</h2>
      {sub ? <p className="mt-3 text-base leading-8 text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

function Index() {
  const publication = Route.useLoaderData();
  const { locale, dir, t, tr } = useMagazineLocale();
  const stories = publication.stories;
  const featured = stories.find((story) => story.featured) ?? stories[0];
  const [search, setSearch] = useState("");
  const [categoryKey, setCategoryKey] = useState("");
  const ArrowIcon = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  // شريط صور سينمائي متحرك بانتقال ناعم متتابع
  const heroSlides = useMemo(() => [
    { src: featured?.coverUrl ?? "/misfat-cover.jpg", labelAr: "مسفاة العبريين", labelEn: "Misfat Al Abriyeen" },
    { src: "/alula-canyon.jpg", labelAr: "أودية العلا ومسارات الصخر", labelEn: "AlUla Sandstone Canyons" },
    { src: "/jeddah-balad.jpg", labelAr: "رواشين جدة التاريخية", labelEn: "Historic Jeddah Balad" },
    { src: "/farasan-sea.jpg", labelAr: "شواطئ جزر فرسان البكر", labelEn: "Farasan Islands Turquoise Waters" },
  ], [featured?.coverUrl]);

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const categories = useMemo(
    () => [...new Map(stories.map((story) => [story.categoryAr, story])).values()].map((story) => ({
      key: story.categoryAr,
      label: locale === "ar" ? story.categoryAr : story.categoryEn,
      image: story.coverUrl ?? "/misfat-cover.jpg",
    })),
    [locale, stories],
  );
  const writers = useMemo(() => [...new Map(stories.map((story) => [story.author.id, story.author])).values()], [stories]);

  const filtering = Boolean(search.trim() || categoryKey);
  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(locale);
    const matches = stories.filter((story) => {
      const okCategory = !categoryKey || story.categoryAr === categoryKey;
      const okSearch = !term || [story.titleAr, story.titleEn, story.excerptAr, story.excerptEn, story.categoryAr, story.categoryEn]
        .some((value) => value.toLocaleLowerCase(locale).includes(term));
      return okCategory && okSearch;
    });
    return filtering ? matches : matches.filter((story) => story.id !== featured?.id);
  }, [categoryKey, featured?.id, filtering, locale, search, stories]);

  const pickCategory = (key: string) => {
    setCategoryKey(key);
    document.getElementById("stories")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="page-enter min-h-screen bg-background text-foreground" dir={dir}>
      <MagazineHeader settings={publication.settings} />

      {featured ? (
        <section className="px-3 pt-3 sm:px-6">
          <div className="relative mx-auto flex min-h-[78svh] max-w-[1320px] overflow-hidden rounded-[2rem] bg-editorial-ink text-editorial-on-ink">
            {heroSlides.map((slide, idx) => (
              <img
                key={slide.src}
                src={slide.src}
                alt={locale === "ar" ? slide.labelAr : slide.labelEn}
                fetchPriority={idx === 0 ? "high" : "low"}
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1600ms] ease-out ${
                  activeSlide === idx
                    ? "scale-105 opacity-100"
                    : "scale-100 opacity-0 pointer-events-none"
                }`}
              />
            ))}

            <div className="absolute inset-0 bg-gradient-to-t from-editorial-ink/95 via-editorial-ink/40 to-editorial-ink/15" />

            <div className="absolute bottom-6 end-6 z-20 flex items-center gap-1.5 sm:bottom-10 sm:end-12">
              {heroSlides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    activeSlide === idx ? "w-8 bg-editorial-teal" : "w-2 bg-editorial-on-ink/30 hover:bg-editorial-on-ink/60"
                  }`}
                />
              ))}
            </div>

            <div className="relative z-10 flex w-full flex-col justify-end gap-10 p-6 sm:p-12 lg:p-16">
              <div className="max-w-3xl">
                <p className="rise w-fit rounded-full border border-editorial-on-ink/25 bg-editorial-on-ink/10 px-4 py-1.5 text-sm backdrop-blur-md" style={{ "--d": "100ms" } as CSSProperties}>
                  {locale === "ar" ? publication.settings.taglineAr : publication.settings.taglineEn}
                </p>
                <h1 className="rise mt-5 font-display text-4xl leading-[1.15] sm:text-6xl lg:text-7xl" style={{ "--d": "250ms" } as CSSProperties}>
                  {t("heroKicker")}
                </h1>
                <p className="rise mt-5 max-w-xl text-base leading-8 text-editorial-on-ink/80 sm:text-lg" style={{ "--d": "400ms" } as CSSProperties}>
                  {t("heroSubline")}
                </p>
                <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ "--d": "550ms" } as CSSProperties}>
                  <Button asChild size="lg" className="rounded-full bg-editorial-teal px-7 text-editorial-ink font-semibold hover:bg-editorial-teal/90">
                    <Link to="/stories/$slug" params={{ slug: featured.slug }}>
                      {t("readStory")}
                      <ArrowIcon aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="ghost" className="rounded-full px-6 text-editorial-on-ink hover:bg-editorial-on-ink/10 hover:text-editorial-on-ink">
                    <Link to="/" hash="stories">
                      {t("exploreStories")}
                      <ArrowDown aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>

              <Link
                to="/stories/$slug"
                params={{ slug: featured.slug }}
                className="rise group hidden w-fit max-w-md items-center gap-4 rounded-2xl border border-editorial-on-ink/20 bg-editorial-ink/40 p-4 backdrop-blur-xl transition-colors hover:bg-editorial-ink/60 sm:flex"
                style={{ "--d": "700ms" } as CSSProperties}
              >
                <span className="min-w-0">
                  <span className="block text-xs text-editorial-teal">{t("coverLabel")} · {locale === "ar" ? featured.categoryAr : featured.categoryEn}</span>
                  <span className="mt-1 block truncate font-display text-lg">{locale === "ar" ? featured.titleAr : featured.titleEn}</span>
                </span>
                <ArrowIcon aria-hidden="true" className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <section id="stories" className="scroll-mt-24 px-3 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-[1320px]">
          <Reveal className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(260px,0.5fr)] md:items-end">
            <SectionHead title={tr("أحدث القصص والرحلات", "Latest stories")} sub={t("latestStoriesSubtitle")} />
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className="h-12 rounded-full bg-card ps-11"
              />
            </div>
          </Reveal>

          <div className="scroll-hide mt-8 flex gap-2 overflow-x-auto pb-1">
            {[{ key: "", label: t("allStories") }, ...categories].map((category) => (
              <button
                key={category.key || "all"}
                type="button"
                onClick={() => setCategoryKey(category.key)}
                aria-pressed={categoryKey === category.key}
                className={`shrink-0 rounded-full border px-5 py-2 text-sm transition-colors ${
                  categoryKey === category.key
                    ? "border-editorial-ink bg-editorial-ink text-editorial-on-ink"
                    : "border-border bg-card text-muted-foreground hover:border-editorial-teal hover:text-foreground"
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>

          {visible.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((story, index) => (
                <Reveal key={story.id} delay={(index % 3) * 90} className={index === 0 && !filtering ? "sm:col-span-2" : ""}>
                  <MagazineStoryCard story={story} locale={locale} variant={index === 0 && !filtering ? "lead" : "card"} />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-3xl bg-card py-10 text-center text-sm text-muted-foreground">{t("noResults")}</p>
          )}
        </div>
      </section>

      <section id="destinations" className="scroll-mt-24 bg-editorial-sand/60 py-20 sm:py-28">
        <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <Reveal>
            <SectionHead title={t("allDestinations")} sub={t("heroSubline")} />
          </Reveal>
          <div className="scroll-hide -mx-3 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-3 pb-2 sm:-mx-6 sm:px-6">
            {categories.map((category, index) => (
              <button
                key={category.key}
                type="button"
                onClick={() => pickCategory(category.key)}
                className="card-lift group relative aspect-[3/4] w-[min(260px,70vw)] shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-muted text-start"
              >
                <img src={category.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110" />
                <span className="absolute inset-0 bg-gradient-to-t from-editorial-ink/85 via-editorial-ink/10 to-transparent" />
                <span className="absolute inset-x-5 bottom-5 font-display text-2xl leading-snug text-editorial-on-ink">
                  {category.label}
                  <span className="mt-1 block text-xs font-normal text-editorial-on-ink/70">{String(index + 1).padStart(2, "0")}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="writers" className="scroll-mt-24 px-3 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-[1320px]">
          <Reveal>
            <SectionHead title={t("writers")} sub={t("writersSubtitle")} />
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {writers.map((writer, index) => (
              <Reveal key={writer.id} delay={index * 90}>
                <Link
                  to="/writers/$writerId"
                  params={{ writerId: writer.id }}
                  className="card-lift group flex items-center gap-4 rounded-3xl bg-card p-5"
                >
                  {writer.avatarUrl ? (
                    <img src={writer.avatarUrl} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-editorial-teal/20 font-display text-2xl text-editorial-teal-deep">
                      {writer.fullName.slice(0, 1)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">{writer.fullName}</span>
                    <span className="mt-0.5 block line-clamp-1 text-xs text-muted-foreground">{writer.bio || t("authorBioFallback")}</span>
                  </span>
                  <ArrowIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5" />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <MagazineFooter settings={publication.settings} />
    </main>
  );
}
