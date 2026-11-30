import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { defaultMagazineSettings } from "@/lib/magazine-content";
import { canEditArticle, canManageTeam, canPublishArticle } from "@/lib/magazine-permissions";
import { loadPublicMagazine, loadPublicStory, loadPublicWriter } from "@/lib/magazine.server";
import type {
  ArticleStatus,
  ContentBlock,
  MagazinePublication,
  MagazineRole,
  PublicStory,
  StudioArticleItem,
  StudioOverview,
  WriterProfile,
} from "@/lib/magazine-types";

const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("paragraph"),
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal("heading"),
    text: z.string().min(1),
    level: z.union([z.literal(2), z.literal(3)]).optional(),
  }),
  z.object({
    type: z.literal("quote"),
    text: z.string().min(1),
    attribution: z.string().optional(),
  }),
  z.object({
    type: z.literal("link"),
    url: z.string().url(),
    label: z.string().min(1),
  }),
  z.object({
    type: z.literal("image"),
    path: z.string().min(1),
    alt: z.string().min(1),
    caption: z.string().optional(),
    url: z.string().optional(),
  }),
  z.object({
    type: z.literal("callout"),
    text: z.string().min(1),
    title: z.string().optional(),
  }),
  z.object({
    type: z.literal("divider"),
  }),
]);

const articlePayloadSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(2).max(120),
  titleAr: z.string().min(1),
  titleEn: z.string().min(1),
  excerptAr: z.string().min(1),
  excerptEn: z.string().min(1),
  categoryAr: z.string().min(1),
  categoryEn: z.string().min(1),
  coverPath: z.string().nullable().optional(),
  coverAltAr: z.string().default(""),
  coverAltEn: z.string().default(""),
  status: z.enum(["draft", "in_review", "scheduled", "published", "archived"]),
  featured: z.boolean().default(false),
  readingMinutes: z.number().int().min(1).default(3),
  publishedAt: z.string().nullable().optional(),
  scheduledFor: z.string().nullable().optional(),
  contentAr: z.array(contentBlockSchema).default([]),
  contentEn: z.array(contentBlockSchema).default([]),
  seoTitleAr: z.string().default(""),
  seoTitleEn: z.string().default(""),
  seoDescriptionAr: z.string().default(""),
  seoDescriptionEn: z.string().default(""),
});

async function authenticateCaller(authHeader?: string | null): Promise<{ userId: string; email: string }> {
  if (!authHeader) throw new Error("UNAUTHORIZED");
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new Error("UNAUTHORIZED");

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) throw new Error("UNAUTHORIZED");

  return { userId: data.user.id, email: data.user.email ?? "" };
}

async function getUserRoles(userId: string): Promise<MagazineRole[]> {
  const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((row) => row.role as MagazineRole);
}

export const getMagazinePublication = createServerFn({ method: "GET" }).handler(
  async (): Promise<MagazinePublication> => {
    return loadPublicMagazine();
  },
);

export const getPublicStory = createServerFn({ method: "GET" })
  .validator((d: { slug: string }) => d)
  .handler(async ({ data }): Promise<PublicStory | null> => {
    return loadPublicStory(data.slug);
  });

export const getPublicWriter = createServerFn({ method: "GET" })
  .validator((d: { id: string }) => d)
  .handler(async ({ data }): Promise<WriterProfile | null> => {
    return loadPublicWriter(data.id);
  });

export const recordArticleView = createServerFn({ method: "POST" })
  .validator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    try {
      await supabaseAdmin.rpc("increment_article_views" as any, { article_slug: data.slug });
      return { success: true };
    } catch {
      return { success: false };
    }
  });

export const generateArticleMetadataAI = createServerFn({ method: "POST" })
  .validator(
    (d: {
      authHeader: string;
      title?: string;
      draftText: string;
      category?: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    await authenticateCaller(data.authHeader);
    const apiKey = process.env.LOVABLE_API_KEY;

    if (apiKey) {
      try {
        const prompt = `أنت خبير تحرير مجلة سياحية فاخرة ثنائية اللغة (عربي وإنجليزي).
بناءً على مسودة المقال التالية:
${data.draftText.slice(0, 3000)}
${data.category ? `التصنيف: ${data.category}` : ""}

المطلوب: توليد البيانات بصيغة JSON حصراً بالشكل التالي دون أي نصوص إضافية:
{
  "titleAr": "عنوان جذاب وفخم باللغة العربية",
  "titleEn": "Compelling luxury travel title in English",
  "excerptAr": "ملخص مشوّق لا يتجاوز 150 حرفاً بالعربية",
  "excerptEn": "Engaging excerpt under 160 characters in English",
  "slug": "english-kebab-case-slug",
  "seoTitleAr": "عنوان لمحركات البحث 50-60 حرفاً",
  "seoTitleEn": "SEO Title 50-60 chars in English",
  "seoDescriptionAr": "وصف ميتا دقيق لمحركات البحث بالعربية",
  "seoDescriptionEn": "Precise meta description for search engines in English",
  "categoryAr": "${data.category || "وجهات وسياحة"}",
  "categoryEn": "Destinations & Travel"
}`;

        const res = await fetch("https://ai.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
          }),
        });

        if (res.ok) {
          const json = await res.json();
          const content = json.choices?.[0]?.message?.content;
          if (content) {
            return JSON.parse(content);
          }
        }
      } catch {
        // Fallback below
      }
    }

    const firstSentence = data.draftText.trim().split("\n")[0] || data.title || "رحلة استكشافية جديدة";
    const slugBase = (data.title || "story")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "travel-tale";

    return {
      titleAr: data.title || firstSentence.slice(0, 70),
      titleEn: "Journey Through Exceptional Destinations",
      excerptAr: data.draftText.slice(0, 140).trim(),
      excerptEn: "An immersive journey discovering authentic heritage, serene landscapes, and culture.",
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      seoTitleAr: `${data.title || firstSentence.slice(0, 50)} | السياحة اليوم`,
      seoTitleEn: "Extraordinary Travel Tale | Tourism Today",
      seoDescriptionAr: data.draftText.slice(0, 150).trim(),
      seoDescriptionEn: "Discover curated travel tales and stunning cultural journeys.",
      categoryAr: data.category || "وجهات وسياحة",
      categoryEn: "Destinations & Travel",
    };
  });

export const loadStudioData = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string }) => d)
  .handler(async ({ data }): Promise<StudioOverview> => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    const primaryRole = roles.includes("admin") ? "admin" : roles.includes("editor") ? "editor" : roles.includes("author") ? "author" : null;

    let articlesQuery = supabaseAdmin.from("articles").select("*");
    if (primaryRole === "author") {
      articlesQuery = articlesQuery.eq("author_id", userId);
    }
    const { data: articlesRows } = await articlesQuery.order("created_at", { ascending: false });

    const authorIds = [...new Set((articlesRows ?? []).map((row) => row.author_id))];
    const { data: authorsProfiles } = authorIds.length > 0
      ? await supabaseAdmin.from("profiles").select("id, full_name, avatar_path").in("id", authorIds)
      : { data: [] };
    const authorsMap = new Map((authorsProfiles ?? []).map((p) => [p.id, p]));

    const articles: StudioArticleItem[] = (articlesRows ?? []).map((row) => {
      const p = authorsMap.get(row.author_id);
      return {
        id: row.id,
        slug: row.slug,
        titleAr: row.title_ar,
        titleEn: row.title_en,
        excerptAr: row.excerpt_ar,
        excerptEn: row.excerpt_en,
        categoryAr: row.category_ar,
        categoryEn: row.category_en,
        coverPath: row.cover_path,
        coverUrl: null,
        coverAltAr: row.cover_alt_ar,
        coverAltEn: row.cover_alt_en,
        authorId: row.author_id,
        authorName: p?.full_name || "محرر",
        authorAvatarUrl: null,
        status: row.status as ArticleStatus,
        featured: row.featured,
        readingMinutes: row.reading_minutes,
        publishedAt: row.published_at,
        scheduledFor: row.scheduled_at,
        viewCount: (row as any).views_count ?? 0,
        contentAr: (row.content_ar as unknown as ContentBlock[]) || [],
        contentEn: (row.content_en as unknown as ContentBlock[]) || [],
        seoTitleAr: row.seo_title_ar || "",
        seoTitleEn: row.seo_title_en || "",
        seoDescriptionAr: row.seo_description_ar || "",
        seoDescriptionEn: row.seo_description_en || "",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });

    let team: StudioOverview["team"] = [];
    let joinRequests: StudioOverview["joinRequests"] = [];

    if (canManageTeam(roles)) {
      const { data: rolesData } = await supabaseAdmin.from("user_roles").select("user_id, role");
      const teamUserIds = (rolesData ?? []).map((r) => r.user_id);
      const { data: profilesData } = teamUserIds.length > 0
        ? await supabaseAdmin.from("profiles").select("id, full_name, bio, avatar_path").in("id", teamUserIds)
        : { data: [] };
      const profileById = new Map((profilesData ?? []).map((p) => [p.id, p]));

      team = (rolesData ?? []).map((r) => {
        const pr = profileById.get(r.user_id);
        return {
          userId: r.user_id,
          email: "",
          fullName: pr?.full_name || "عضو فريق",
          role: r.role as MagazineRole,
          avatarUrl: null,
          bio: pr?.bio || null,
        };
      });

      const { data: reqs } = await supabaseAdmin.from("membership_requests" as any).select("*").order("created_at", { ascending: false });
      if (reqs) {
        joinRequests = reqs.map((rq: any) => ({
          id: rq.id,
          userId: rq.user_id,
          email: rq.email,
          fullName: rq.full_name,
          requestedRole: rq.requested_role,
          bio: rq.bio,
          status: rq.status,
          createdAt: rq.created_at,
        }));
      }
    }

    const { data: settingsRow } = await supabaseAdmin.from("magazine_settings").select("*").eq("id", 1).maybeSingle();
    const totalViews = articles.reduce((acc, curr) => acc + (curr.viewCount || 0), 0);

    return {
      userRole: primaryRole,
      canManageTeam: canManageTeam(roles),
      canPublish: canPublishArticle(roles),
      articles,
      team,
      joinRequests,
      totalViews,
      settings: settingsRow ? {
        nameAr: settingsRow.name_ar,
        nameEn: settingsRow.name_en,
        taglineAr: settingsRow.tagline_ar,
        taglineEn: settingsRow.tagline_en,
        logoUrl: null,
      } : defaultMagazineSettings,
    };
  });

export const saveStudioArticle = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; article: z.infer<typeof articlePayloadSchema> }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    const payload = articlePayloadSchema.parse(data.article);

    if (payload.id) {
      const { data: existing } = await supabaseAdmin.from("articles").select("*").eq("id", payload.id).single();
      if (!existing) throw new Error("ARTICLE_NOT_FOUND");
      if (!canEditArticle(roles, userId, existing.author_id, existing.status as ArticleStatus)) {
        throw new Error("FORBIDDEN");
      }
    }

    if ((payload.status === "published" || payload.status === "scheduled") && !canPublishArticle(roles)) {
      payload.status = "in_review";
    }

    const record = {
      slug: payload.slug,
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      excerpt_ar: payload.excerptAr,
      excerpt_en: payload.excerptEn,
      category_ar: payload.categoryAr,
      category_en: payload.categoryEn,
      cover_path: payload.coverPath ?? null,
      cover_alt_ar: payload.coverAltAr,
      cover_alt_en: payload.coverAltEn,
      status: payload.status as any,
      featured: payload.featured,
      reading_minutes: payload.readingMinutes,
      published_at: payload.status === "published" ? (payload.publishedAt || new Date().toISOString()) : null,
      scheduled_at: payload.status === "scheduled" ? payload.scheduledFor : null,
      content_ar: payload.contentAr as any,
      content_en: payload.contentEn as any,
      seo_title_ar: payload.seoTitleAr,
      seo_title_en: payload.seoTitleEn,
      seo_description_ar: payload.seoDescriptionAr,
      seo_description_en: payload.seoDescriptionEn,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { data: updated, error } = await supabaseAdmin.from("articles").update(record).eq("id", payload.id).select().single();
      if (error) throw new Error(error.message);
      return { success: true, id: updated.id };
    }

    const insertRecord = {
      ...record,
      author_id: userId,
    };
    const { data: created, error } = await supabaseAdmin.from("articles").insert(insertRecord).select().single();
    if (error) throw new Error(error.message);
    return { success: true, id: created.id };
  });

export const deleteStudioArticle = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; articleId: string }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    const { data: existing } = await supabaseAdmin.from("articles").select("*").eq("id", data.articleId).single();
    if (!existing) throw new Error("ARTICLE_NOT_FOUND");
    if (!canEditArticle(roles, userId, existing.author_id, existing.status as ArticleStatus)) {
      throw new Error("FORBIDDEN");
    }
    const { error } = await supabaseAdmin.from("articles").delete().eq("id", data.articleId);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const submitJoinRequest = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; fullName: string; requestedRole: "author" | "editor"; bio?: string }) => d)
  .handler(async ({ data }) => {
    const { userId, email } = await authenticateCaller(data.authHeader);
    const { error } = await supabaseAdmin.from("membership_requests" as any).insert({
      user_id: userId,
      email,
      full_name: data.fullName,
      requested_role: data.requestedRole,
      bio: data.bio || null,
      status: "pending",
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const reviewJoinRequest = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; requestId: string; decision: "approved" | "rejected" }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    if (!canManageTeam(roles)) throw new Error("FORBIDDEN");

    const { data: req } = await supabaseAdmin.from("membership_requests" as any).select("*").eq("id", data.requestId).single();
    if (!req) throw new Error("REQUEST_NOT_FOUND");

    if (data.decision === "approved") {
      await supabaseAdmin.from("user_roles").upsert({
        user_id: req.user_id,
        role: req.requested_role,
      });
      await supabaseAdmin.from("profiles").upsert({
        id: req.user_id,
        full_name: req.full_name,
        bio: req.bio || "",
        updated_at: new Date().toISOString(),
      });
    }

    await supabaseAdmin.from("membership_requests" as any).update({
      status: data.decision,
      reviewed_at: new Date().toISOString(),
      reviewed_by: userId,
    }).eq("id", data.requestId);

    return { success: true };
  });

export const updateTeamMemberRole = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; targetUserId: string; newRole: MagazineRole }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    if (!canManageTeam(roles)) throw new Error("FORBIDDEN");
    if (userId === data.targetUserId) throw new Error("CANNOT_MODIFY_OWN_ROLE");

    await supabaseAdmin.from("user_roles").upsert({
      user_id: data.targetUserId,
      role: data.newRole,
    });
    return { success: true };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; fullName: string; bio: string; avatarPath?: string | null }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const { error } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      full_name: data.fullName,
      bio: data.bio,
      avatar_path: data.avatarPath ?? null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const updateMagazineSettings = createServerFn({ method: "POST" })
  .validator((d: { authHeader: string; nameAr: string; nameEn: string; taglineAr: string; taglineEn: string }) => d)
  .handler(async ({ data }) => {
    const { userId } = await authenticateCaller(data.authHeader);
    const roles = await getUserRoles(userId);
    if (!canManageTeam(roles)) throw new Error("FORBIDDEN");

    const { error } = await supabaseAdmin.from("magazine_settings").update({
      name_ar: data.nameAr,
      name_en: data.nameEn,
      tagline_ar: data.taglineAr,
      tagline_en: data.taglineEn,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);

    if (error) throw new Error(error.message);
    return { success: true };
  });
