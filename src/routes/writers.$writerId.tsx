import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";

import { MagazineFooter, MagazineHeader, MagazineStoryCard } from "@/components/magazine-shell";
import { Reveal } from "@/components/reveal";
import { useMagazineLocale } from "@/hooks/use-magazine-locale";
import { getMagazinePublication, getPublicWriter } from "@/lib/magazine.functions";
import { editorialStories, fallbackPublication } from "@/lib/magazine-content";
import type { MagazineSettings, WriterProfile } from "@/lib/magazine-types";

interface WriterPageData {
  writer: WriterProfile | null;
  settings: MagazineSettings;
}

export const Route = createFileRoute("/writers/$writerId")({
  loader: async ({ params }): Promise<WriterPageData> => {
    let writer: WriterProfile | null = null;
    try {
      writer = await getPublicWriter({ data: { id: params.writerId } });
    } catch {
      writer = null;
    }
    if (!writer) {
      const stories = editorialStories.filter((story) => story.author.id === params.writerId);
      const firstStory = stories[0];
      if (firstStory) {
        writer = { ...firstStory.author, role: "author", articleCount: stories.length, stories };
      }
    }
    let settings = fallbackPublication.settings;
    try {
      const publication = await getMagazinePublication();
      settings = publication.settings;
    } catch {
      settings = fallbackPublication.settings;
    }
    return { writer, settings };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.writer?.fullName;
    return { meta: [{ title: name ? `${name} — السياحة اليوم` : "السياحة اليوم" }] };
  },
  component: WriterPage,
});

function WriterPage() {
  const { writer, settings } = Route.useLoaderData();
  const { locale, dir, t } = useMagazineLocale();
  const ArrowIcon = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  return (
    <main className="page-enter min-h-screen bg-background text-foreground" dir={dir}>
      <MagazineHeader settings={settings} />

      {!writer ? (
        <section className="mx-auto max-w-xl px-6 py-32 text-center">
          <h1 className="font-display text-4xl">{t("writerNotFound")}</h1>
          <Link to="/" hash="writers" className="mt-8 inline-flex items-center gap-2 rounded-full bg-editorial-ink px-6 py-3 text-sm text-editorial-on-ink">
            {t("backToStories")}
            <ArrowIcon aria-hidden="true" className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <>
          <section className="px-3 pt-3 sm:px-6">
            <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-6 rounded-[2rem] bg-editorial-ink px-6 py-16 text-center text-editorial-on-ink sm:py-24">
              {writer.avatarUrl ? (
                <img src={writer.avatarUrl} alt="" className="rise h-28 w-28 rounded-full object-cover ring-4 ring-editorial-teal/40" />
              ) : (
                <span className="rise grid h-28 w-28 place-items-center rounded-full bg-editorial-teal/25 font-display text-5xl text-editorial-teal ring-4 ring-editorial-teal/30">
                  {writer.fullName.slice(0, 1)}
                </span>
              )}
              <div className="rise" style={{ animationDelay: "150ms" }}>
                <p className="mx-auto w-fit rounded-full border border-editorial-on-ink/25 px-4 py-1 text-xs">
                  {t(writer.role === "admin" ? "roleAdmin" : writer.role === "editor" ? "roleEditor" : "roleAuthor")}
                </p>
                <h1 className="mt-4 font-display text-4xl sm:text-6xl">{writer.fullName}</h1>
                <p className="mx-auto mt-4 max-w-xl text-base leading-8 text-editorial-on-ink/75">{writer.bio || t("authorBioFallback")}</p>
                <p className="mt-5 text-sm text-editorial-teal">
                  {writer.articleCount} {t("articleCount")}
                </p>
              </div>
            </div>
          </section>

          <section className="px-3 py-20 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-[1320px]">
              <Reveal>
                <h2 className="font-display text-3xl sm:text-4xl">{t("writerStories")}</h2>
              </Reveal>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {writer.stories.map((story, index) => (
                  <Reveal key={story.id} delay={(index % 3) * 90}>
                    <MagazineStoryCard story={story} locale={locale} />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      <MagazineFooter settings={settings} />
    </main>
  );
}
