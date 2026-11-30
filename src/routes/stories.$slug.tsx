import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpLeft, ArrowUpRight, Check, Eye, Link2, Minus, Plus, Share2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { MagazineFooter, MagazineHeader, MagazineStoryCard } from "@/components/magazine-shell";
import { Reveal } from "@/components/reveal";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import { getMagazinePublication, getPublicStory, recordArticleView } from "@/lib/magazine.functions";
import { editorialStories, fallbackPublication } from "@/lib/magazine-content";
import type { ContentBlock, MagazineSettings, PublicStory } from "@/lib/magazine-types";

interface StoryPageData {
  story: PublicStory | null;
  related: PublicStory[];
  settings: MagazineSettings;
}

const SIZE_KEY = "tourism-today-reading-size";

export const Route = createFileRoute("/stories/$slug")({
  loader: async ({ params }): Promise<StoryPageData> => {
    let story: PublicStory | null = null;
    try {
      story = await getPublicStory({ data: { slug: params.slug } });
    } catch {
      story = null;
    }
    story = story ?? editorialStories.find((item) => item.slug === params.slug) ?? null;

    let pool = fallbackPublication;
    try {
      const publication = await getMagazinePublication();
      if (publication.stories.length > 0) pool = publication;
    } catch {
      pool = fallbackPublication;
    }
    const related = pool.stories.filter((item) => item.slug !== params.slug).slice(0, 3);
    return { story, related, settings: pool.settings };
  },
  head: ({ loaderData }) => {
    const story = loaderData?.story;
    if (!story) return { meta: [{ title: "السياحة اليوم" }] };
    const title = story.seoTitleAr || story.titleAr;
    const description = story.seoDescriptionAr || story.excerptAr;
    const meta = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (story.coverUrl?.startsWith("https://")) {
      meta.push({ property: "og:image", content: story.coverUrl }, { name: "twitter:image", content: story.coverUrl });
    }
    return { meta };
  },
  component: StoryPage,
});

function StoryBlock({ block, index }: { block: ContentBlock; index: number }) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text}</p>;
    case "heading":
      return <h2 id={`section-${index}`}>{block.text}</h2>;
    case "quote":
      return (
        <blockquote>
          <p>{block.text}</p>
          {block.attribution ? <cite>{block.attribution}</cite> : null}
        </blockquote>
      );
    case "callout":
      return (
        <aside className="my-8 rounded-2xl border border-editorial-teal/40 bg-editorial-sand/60 p-6 text-foreground">
          {block.title ? <h4 className="font-display font-bold text-base text-editorial-teal-deep mb-2">{block.title}</h4> : null}
          <p className="text-sm leading-7">{block.text}</p>
        </aside>
      );
    case "divider":
      return <hr className="my-10 border-border" />;
    case "link":
      return /^https?:\/\//i.test(block.url) ? (
        <a className="story-link" href={block.url} target="_blank" rel="noopener noreferrer nofollow">
          <span>{block.label}</span>
          <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </a>
      ) : null;
    case "image":
      return (
        <figure className="story-figure">
          <img src={block.url ?? block.path} alt={block.alt} loading="lazy" />
          {block.caption ? <figcaption>{block.caption}</figcaption> : null}
        </figure>
      );
    default:
      return null;
  }
}

function StoryPage() {
  const { story, related, settings } = Route.useLoaderData();
  const { locale, dir, t, tr } = useMagazineLocale();
  const articleRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [size, setSize] = useState(1);
  const [copied, setCopied] = useState(false);
  const [activeId, setActiveId] = useState("");
  const ArrowIcon = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  // تسجيل زيارة القصة في عداد الزيارات
  useEffect(() => {
    if (story?.slug) {
      void recordArticleView({ data: { slug: story.slug } });
    }
  }, [story?.slug]);

  const blocks = useMemo<ContentBlock[]>(() => {
    if (!story) return [];
    const primary = locale === "ar" ? story.contentAr : story.contentEn;
    return primary.length > 0 ? primary : locale === "ar" ? story.contentEn : story.contentAr;
  }, [locale, story]);
  const headings = useMemo(
    () => blocks.flatMap((block, index) => (block.type === "heading" ? [{ id: `section-${index}`, text: block.text }] : [])),
    [blocks],
  );

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(SIZE_KEY));
      if (saved === 0 || saved === 1 || saved === 2) setSize(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = articleRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const value = (window.innerHeight * 0.35 - rect.top) / Math.max(rect.height, 1);
      setProgress(Math.min(1, Math.max(0, value)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [story?.id, locale, size]);

  useEffect(() => {
    if (headings.length === 0 || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActiveId(visible.target.id);
      },
      { rootMargin: "-18% 0px -66% 0px" },
    );
    headings.forEach((heading) => {
      const node = document.getElementById(heading.id);
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [headings]);

  const changeSize = (next: number) => {
    const value = Math.min(2, Math.max(0, next));
    setSize(value);
    try {
      window.localStorage.setItem(SIZE_KEY, String(value));
    } catch {
      // ignore
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const share = async () => {
    if (!story) return;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: locale === "ar" ? story.titleAr : story.titleEn, url: window.location.href });
      } catch {
        // ignore
      }
      return;
    }
    await copyLink();
  };

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-full border border-border bg-card p-1" role="group" aria-label={tr("حجم الخط", "Text size")}>
        <button type="button" onClick={() => changeSize(size - 1)} disabled={size === 0} aria-label={tr("تصغير الخط", "Smaller text")} className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-editorial-teal/15 disabled:opacity-35">
          <Minus aria-hidden="true" className="h-4 w-4" />
        </button>
        <span aria-hidden="true" className="px-1 font-display text-sm">Aa</span>
        <button type="button" onClick={() => changeSize(size + 1)} disabled={size === 2} aria-label={tr("تكبير الخط", "Larger text")} className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-editorial-teal/15 disabled:opacity-35">
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <button type="button" onClick={copyLink} className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm transition-colors hover:border-editorial-teal">
        {copied ? <Check aria-hidden="true" className="h-4 w-4 text-editorial-teal-deep" /> : <Link2 aria-hidden="true" className="h-4 w-4" />}
        {copied ? t("copied") : t("copyLink")}
      </button>
      <button type="button" onClick={share} className="inline-flex h-11 items-center gap-2 rounded-full bg-editorial-ink px-4 text-sm text-editorial-on-ink transition-opacity hover:opacity-90">
        <Share2 aria-hidden="true" className="h-4 w-4" />
        {tr("مشاركة", "Share")}
      </button>
    </div>
  );

  if (!story) {
    return (
      <main className="page-enter min-h-screen bg-background text-foreground" dir={dir}>
        <MagazineHeader settings={settings} />
        <section className="mx-auto max-w-xl px-6 py-32 text-center">
          <h1 className="font-display text-4xl">{t("storyNotFound")}</h1>
          <Link to="/" hash="stories" className="mt-8 inline-flex items-center gap-2 rounded-full bg-editorial-ink px-6 py-3 text-sm text-editorial-on-ink">
            {t("backToStories")}
            <ArrowIcon aria-hidden="true" className="h-4 w-4" />
          </Link>
        </section>
        <MagazineFooter settings={settings} />
      </main>
    );
  }

  const title = locale === "ar" ? story.titleAr : story.titleEn;
  const excerpt = locale === "ar" ? story.excerptAr : story.excerptEn;
  const category = locale === "ar" ? story.categoryAr : story.categoryEn;
  const date = new Date(story.publishedAt).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const minutesLeft = Math.max(1, Math.ceil(story.readingMinutes * (1 - progress)));
  const next = related[0];

  return (
    <main className="page-enter min-h-screen bg-background text-foreground" dir={dir}>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-1">
        <div className="h-full bg-editorial-teal" style={{ transform: `scaleX(${progress})`, transformOrigin: locale === "ar" ? "right" : "left" }} />
      </div>
      <MagazineHeader settings={settings} />

      <article>
        <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 text-center sm:pt-20">
          <Link to="/" hash="stories" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            {t("backToStories")}
          </Link>
          <p className="mx-auto mt-6 w-fit rounded-full bg-editorial-teal/20 px-4 py-1.5 text-xs font-semibold text-editorial-teal-deep">{category}</p>
          <h1 className="mt-5 font-display text-4xl leading-[1.25] text-foreground sm:text-6xl">{title}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{excerpt}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <Link to="/writers/$writerId" params={{ writerId: story.author.id }} className="inline-flex items-center gap-2.5 font-medium text-foreground hover:text-editorial-teal-deep">
              {story.author.avatarUrl ? (
                <img src={story.author.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-full bg-editorial-teal/20 font-display text-editorial-teal-deep">{story.author.fullName.slice(0, 1)}</span>
              )}
              {story.author.fullName}
            </Link>
            <span aria-hidden="true">·</span>
            <time dateTime={story.publishedAt}>{date}</time>
            <span aria-hidden="true">·</span>
            <span>{story.readingMinutes} {t("readMinutes")}</span>
            {story.viewCount ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-editorial-teal-deep font-semibold">
                  <Eye className="h-3.5 w-3.5" />
                  {story.viewCount} {locale === "ar" ? "قراءة" : "reads"}
                </span>
              </>
            ) : null}
          </div>
        </header>

        <div className="px-3 sm:px-6">
          <figure className="mx-auto max-w-[1200px] overflow-hidden rounded-[2rem] bg-muted">
            <img
              src={story.coverUrl ?? "/misfat-cover.jpg"}
              alt={locale === "ar" ? story.coverAltAr : story.coverAltEn}
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/8]"
            />
          </figure>
        </div>

        <div ref={articleRef} className="mx-auto mt-12 grid max-w-[1200px] gap-10 px-5 sm:px-6 lg:grid-cols-[190px_minmax(0,720px)_190px] lg:justify-center lg:gap-14">
          <aside className="hidden lg:block" aria-label={tr("محتوى المقال", "In this story")}>
            {headings.length > 0 ? (
              <nav className="sticky top-32">
                <p className="text-xs font-semibold text-muted-foreground">{tr("في هذا المقال", "In this story")}</p>
                <ul className="mt-4 space-y-1 border-s border-border">
                  {headings.map((heading) => (
                    <li key={heading.id}>
                      <a
                        href={`#${heading.id}`}
                        className={`-ms-px block border-s-2 py-1.5 ps-4 text-sm leading-6 transition-colors ${
                          activeId === heading.id ? "border-editorial-teal text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </aside>

          <div className="min-w-0">
            <div className="mb-10 lg:hidden">{controls}</div>
            <div className="story-body" data-size={size}>
              {blocks.map((block, index) => (
                <StoryBlock key={`${block.type}-${index}`} block={block} index={index} />
              ))}
            </div>

            <div className="mt-16 flex items-center gap-5 rounded-3xl bg-card p-6">
              {story.author.avatarUrl ? (
                <img src={story.author.avatarUrl} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-editorial-teal/20 font-display text-2xl text-editorial-teal-deep">{story.author.fullName.slice(0, 1)}</span>
              )}
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{t("by")}</p>
                <Link to="/writers/$writerId" params={{ writerId: story.author.id }} className="font-display text-xl hover:text-editorial-teal-deep">
                  {story.author.fullName}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm leading-7 text-muted-foreground">{story.author.bio || t("authorBioFallback")}</p>
              </div>
            </div>
          </div>

          <aside className="hidden lg:block" aria-label={tr("أدوات القراءة", "Reading tools")}>
            <div className="sticky top-32 space-y-5">
              {controls}
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {progress >= 0.98 ? tr("أنهيت القراءة", "You finished") : `${tr("متبقٍّ", "About")} ${minutesLeft} ${t("readMinutes")}`}
              </p>
            </div>
          </aside>
        </div>
      </article>

      {next ? (
        <Reveal className="px-3 pt-24 sm:px-6">
          <Link
            to="/stories/$slug"
            params={{ slug: next.slug }}
            className="group relative mx-auto flex min-h-[320px] max-w-[1200px] items-end overflow-hidden rounded-[2rem] bg-editorial-ink p-8 text-editorial-on-ink sm:p-12"
          >
            <img src={next.coverUrl ?? "/misfat-cover.jpg"} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-[900ms] group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-editorial-ink/90 to-editorial-ink/20" />
            <span className="relative max-w-2xl">
              <span className="text-sm text-editorial-teal">{tr("القصة التالية", "Up next")}</span>
              <span className="mt-2 flex items-center gap-4 font-display text-3xl leading-snug sm:text-4xl">
                {locale === "ar" ? next.titleAr : next.titleEn}
                <ArrowIcon aria-hidden="true" className="h-7 w-7 shrink-0 transition-transform group-hover:-translate-y-1" />
              </span>
            </span>
          </Link>
        </Reveal>
      ) : null}

      {related.length > 1 ? (
        <section className="px-3 pb-8 pt-20 sm:px-6">
          <div className="mx-auto max-w-[1320px]">
            <Reveal>
              <h2 className="font-display text-3xl sm:text-4xl">{t("relatedStories")}</h2>
            </Reveal>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 90}>
                  <MagazineStoryCard story={item} locale={locale} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <MagazineFooter settings={settings} />
    </main>
  );
}
