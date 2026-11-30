import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database, Json } from "@/integrations/supabase/types";
import { defaultMagazineSettings } from "@/lib/magazine-content";
import { isPublicAtTime } from "@/lib/magazine-permissions";
import type { ContentBlock, MagazinePublication, PublicAuthor, PublicStory, WriterProfile } from "@/lib/magazine-types";

type ArticleRow = Database["public"]["Tables"]["articles"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

async function parseContentBlocks(value: Json): Promise<ContentBlock[]> {
  if (!Array.isArray(value)) return [];

  const blocks: ContentBlock[] = [];
  for (const candidate of value) {
    if (candidate === null || Array.isArray(candidate) || typeof candidate !== "object") continue;
    const block = candidate as Record<string, Json | undefined>;
    const type = block["type"];
    const text = block["text"];

    if (type === "divider") {
      blocks.push({ type: "divider" });
      continue;
    }

    if (typeof text !== "string") continue;

    if (type === "paragraph") {
      blocks.push({ type, text });
      continue;
    }
    if (type === "heading") {
      const level = block["level"] === 3 ? 3 : 2;
      blocks.push({ type, text, level });
      continue;
    }
    if (type === "quote") {
      const attribution = block["attribution"];
      blocks.push({ type, text, ...(typeof attribution === "string" ? { attribution } : {}) });
      continue;
    }
    if (type === "callout") {
      const title = block["title"];
      blocks.push({ type, text, ...(typeof title === "string" ? { title } : {}) });
      continue;
    }
    if (type === "link") {
      const url = block["url"];
      if (typeof url !== "string" || !isSafeExternalUrl(url)) continue;
      blocks.push({ type, label: text, url });
      continue;
    }
    if (type === "image") {
      const path = block["path"];
      const alt = block["alt"];
      if (typeof path !== "string" || typeof alt !== "string") continue;
      const caption = block["caption"];
      const url = await signedMediaUrl(path);
      blocks.push({ type, path, alt, ...(typeof caption === "string" ? { caption } : {}), ...(url ? { url } : {}) });
    }
  }
  return blocks;
}

function isSafeExternalUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function signedMediaUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabaseAdmin.storage
    .from("magazine-media")
    .createSignedUrl(path, 60 * 60 * 24 * 7);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

function toAuthor(profile: ProfileRow | undefined, imageUrl: string | null): PublicAuthor {
  return {
    id: profile?.id ?? "editorial",
    fullName: profile?.full_name ?? "فريق رِحْلة",
    avatarUrl: imageUrl,
    bio: profile?.bio ?? "",
  };
}

async function toPublicStory(
  row: ArticleRow,
  profiles: Map<string, ProfileRow>,
): Promise<PublicStory> {
  const profile = profiles.get(row.author_id);
  const [coverUrl, avatarUrl, contentAr, contentEn] = await Promise.all([
    signedMediaUrl(row.cover_path),
    signedMediaUrl(profile?.avatar_path ?? null),
    parseContentBlocks(row.content_ar),
    parseContentBlocks(row.content_en),
  ]);

  return {
    id: row.id,
    slug: row.slug,
    titleAr: row.title_ar,
    titleEn: row.title_en,
    excerptAr: row.excerpt_ar,
    excerptEn: row.excerpt_en,
    categoryAr: row.category_ar,
    categoryEn: row.category_en,
    coverUrl,
    coverAltAr: row.cover_alt_ar,
    coverAltEn: row.cover_alt_en,
    author: toAuthor(profile, avatarUrl),
    readingMinutes: row.reading_minutes,
    featured: row.featured,
    publishedAt: row.published_at ?? row.scheduled_at ?? row.created_at,
    contentAr,
    contentEn,
    seoTitleAr: row.seo_title_ar,
    seoTitleEn: row.seo_title_en,
    seoDescriptionAr: row.seo_description_ar,
    seoDescriptionEn: row.seo_description_en,
    viewCount: (row as unknown as { views_count?: number }).views_count ?? 0,
  };
}

async function publicProfilesForRows(rows: ArticleRow[]): Promise<Map<string, ProfileRow>> {
  const authorIds = [...new Set(rows.map((row) => row.author_id))];
  if (authorIds.length === 0) return new Map();

  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, avatar_path, bio, created_at, updated_at")
    .in("id", authorIds);
  return new Map((data ?? []).map((profile) => [profile.id, profile]));
}

function toSettings(
  row: Database["public"]["Tables"]["magazine_settings"]["Row"] | null,
  logoUrl: string | null,
): MagazinePublication["settings"] {
  if (!row) return { ...defaultMagazineSettings };
  return {
    nameAr: row.name_ar,
    nameEn: row.name_en,
    taglineAr: row.tagline_ar,
    taglineEn: row.tagline_en,
    logoUrl,
  };
}

export async function loadPublicMagazine(): Promise<MagazinePublication> {
  const [settingsResult, articlesResult] = await Promise.all([
    supabaseAdmin.from("magazine_settings").select("*").eq("id", 1).maybeSingle(),
    supabaseAdmin
      .from("articles")
      .select("*")
      .in("status", ["published", "scheduled"])
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("scheduled_at", { ascending: false, nullsFirst: false })
      .limit(40),
  ]);

  const now = new Date();
  const rows = (articlesResult.data ?? []).filter((row) =>
    isPublicAtTime(row.status as any, row.published_at, row.scheduled_at, now),
  );
  const profiles = await publicProfilesForRows(rows);
  const stories = await Promise.all(rows.map((row) => toPublicStory(row, profiles)));
  const logoUrl = await signedMediaUrl(settingsResult.data?.logo_path ?? null);

  return { settings: toSettings(settingsResult.data, logoUrl), stories };
}

export async function loadPublicStory(slug: string): Promise<PublicStory | null> {
  const { data } = await supabaseAdmin.from("articles").select("*").eq("slug", slug).maybeSingle();
  if (!data || !isPublicAtTime(data.status as any, data.published_at, data.scheduled_at, new Date())) {
    return null;
  }
  const profiles = await publicProfilesForRows([data]);
  return toPublicStory(data, profiles);
}

export async function loadPublicWriter(id: string): Promise<WriterProfile | null> {
  const [profileResult, articlesResult, roleResult] = await Promise.all([
    supabaseAdmin.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabaseAdmin
      .from("articles")
      .select("*")
      .eq("author_id", id)
      .in("status", ["published", "scheduled"])
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("scheduled_at", { ascending: false, nullsFirst: false })
      .limit(40),
    supabaseAdmin.from("user_roles").select("role").eq("user_id", id).maybeSingle(),
  ]);

  if (!profileResult.data) return null;
  const rows = (articlesResult.data ?? []).filter((row) =>
    isPublicAtTime(row.status as any, row.published_at, row.scheduled_at, new Date()),
  );
  if (rows.length === 0) return null;
  const [avatarUrl, profiles] = await Promise.all([
    signedMediaUrl(profileResult.data.avatar_path),
    publicProfilesForRows(rows),
  ]);
  const stories = await Promise.all(rows.map((row) => toPublicStory(row, profiles)));

  return {
    ...toAuthor(profileResult.data, avatarUrl),
    role: (roleResult.data?.role as any) ?? "author",
    articleCount: stories.length,
    stories,
  };
}
