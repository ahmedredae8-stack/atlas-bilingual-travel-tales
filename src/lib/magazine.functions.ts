import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canEditArticle, canPublishArticle } from "@/lib/magazine-permissions";
import type { MagazineRole } from "@/lib/magazine-types";
import { loadPublicMagazine, loadPublicStory, loadPublicWriter } from "@/lib/magazine.server";

const slugSchema = z.string().trim().min(1).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const safeUrlSchema = z.string().trim().max(2048).url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === "http:" || protocol === "https:";
}, "Only http and https links are supported");

const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().trim().min(1).max(12000) }),
  z.object({ type: z.literal("heading"), text: z.string().trim().min(1).max(180) }),
  z.object({ type: z.literal("quote"), text: z.string().trim().min(1).max(3000), attribution: z.string().trim().max(160).optional() }),
  z.object({ type: z.literal("link"), url: safeUrlSchema, label: z.string().trim().min(1).max(160) }),
  z.object({ type: z.literal("image"), path: z.string().trim().min(1).max(500), alt: z.string().trim().min(1).max(200), caption: z.string().trim().max(240).optional() }),
]);

const roleSchema = z.enum(["admin", "editor", "author"]);
const statusSchema = z.enum(["draft", "scheduled", "published", "archived"]);

export const getMagazinePublication = createServerFn({ method: "GET" }).handler(async () => {
  return loadPublicMagazine();
});

export const getPublicStory = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: slugSchema }).parse(input))
  .handler(async ({ data }) => loadPublicStory(data.slug));

export const getPublicWriter = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => loadPublicWriter(data.id));

export const saveMagazineArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    id: z.string().uuid().optional(),
    slug: slugSchema,
    titleAr: z.string().trim().min(2).max(180),
    titleEn: z.string().trim().min(2).max(180),
    excerptAr: z.string().trim().max(800),
    excerptEn: z.string().trim().max(800),
    categoryAr: z.string().trim().min(1).max(60),
    categoryEn: z.string().trim().min(1).max(60),
    contentAr: z.array(contentBlockSchema).max(100),
    contentEn: z.array(contentBlockSchema).max(100),
    coverPath: z.string().trim().max(500).nullable(),
    coverAltAr: z.string().trim().max(240),
    coverAltEn: z.string().trim().max(240),
    authorId: z.string().uuid(),
    status: statusSchema,
    scheduledAt: z.string().datetime().nullable(),
    readingMinutes: z.number().int().min(1).max(90),
    featured: z.boolean(),
    seoTitleAr: z.string().trim().max(180),
    seoTitleEn: z.string().trim().max(180),
    seoDescriptionAr: z.string().trim().max(320),
    seoDescriptionEn: z.string().trim().max(320),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: roleRows, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError) throw new Error("Could not check editorial permissions");

    const roles = (roleRows ?? []).map((row) => row.role) as MagazineRole[];
    const canEdit = canEditArticle(roles, data.authorId, context.userId, data.status);
    const canManage = canPublishArticle(roles);
    if (!canEdit && !canManage) throw new Error("You do not have permission to edit this story");
    if (!canManage && data.status !== "draft") throw new Error("Only editors can publish or schedule stories");
    if (data.status === "scheduled" && (!data.scheduledAt || new Date(data.scheduledAt).getTime() <= Date.now())) {
      throw new Error("Choose a future time before scheduling");
    }

    const now = new Date().toISOString();
    const row = {
      slug: data.slug,
      title_ar: data.titleAr,
      title_en: data.titleEn,
      excerpt_ar: data.excerptAr,
      excerpt_en: data.excerptEn,
      category_ar: data.categoryAr,
      category_en: data.categoryEn,
      content_ar: data.contentAr as never,
      content_en: data.contentEn as never,
      cover_path: data.coverPath,
      cover_alt_ar: data.coverAltAr,
      cover_alt_en: data.coverAltEn,
      author_id: data.authorId,
      status: data.status,
      published_at: data.status === "published" ? now : null,
      scheduled_at: data.status === "scheduled" ? data.scheduledAt : null,
      reading_minutes: data.readingMinutes,
      featured: data.featured,
      seo_title_ar: data.seoTitleAr,
      seo_title_en: data.seoTitleEn,
      seo_description_ar: data.seoDescriptionAr,
      seo_description_en: data.seoDescriptionEn,
      updated_at: now,
    };

    const result = data.id
      ? await context.supabase.from("articles").update(row).eq("id", data.id).select("id, slug, status").single()
      : await context.supabase.from("articles").insert({ ...row, created_at: now }).select("id, slug, status").single();
    if (result.error || !result.data) throw new Error("Could not save this story");
    return result.data;
  });

export const deleteMagazineDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: roleRows } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    const roles = (roleRows ?? []).map((row) => row.role) as MagazineRole[];
    if (!roles.some((role) => role === "author" || role === "editor" || role === "admin")) {
      throw new Error("You do not have permission to delete this story");
    }
    const { error } = await context.supabase.from("articles").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete this story");
    return { success: true };
  });

export const updateWriterProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    fullName: z.string().trim().min(2).max(100),
    bio: z.string().trim().max(1200),
    avatarPath: z.string().trim().max(500).nullable(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update({
      full_name: data.fullName,
      bio: data.bio,
      avatar_path: data.avatarPath,
      updated_at: new Date().toISOString(),
    }).eq("id", context.userId);
    if (error) throw new Error("Could not update your profile");
    return { success: true };
  });

export const updateMagazineIdentity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    nameAr: z.string().trim().min(2).max(80),
    nameEn: z.string().trim().min(2).max(80),
    taglineAr: z.string().trim().min(2).max(180),
    taglineEn: z.string().trim().min(2).max(180),
    logoPath: z.string().trim().max(500).nullable(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: roleRows } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roleRows ?? []).some((row) => row.role === "admin")) throw new Error("Only magazine admins can update its identity");
    const { error } = await context.supabase.from("magazine_settings").update({
      name_ar: data.nameAr,
      name_en: data.nameEn,
      tagline_ar: data.taglineAr,
      tagline_en: data.taglineEn,
      logo_path: data.logoPath,
      updated_by: context.userId,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (error) throw new Error("Could not update the magazine identity");
    return { success: true };
  });

export const updateMagazineMemberRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ userId: z.string().uuid(), role: roleSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: actingRoles } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (!(actingRoles ?? []).some((row) => row.role === "admin")) throw new Error("Only magazine admins can change roles");
    if (data.userId === context.userId && data.role !== "admin") throw new Error("The active administrator cannot remove their own role");

    const { data: currentRoles } = await context.supabase.from("user_roles").select("role").eq("user_id", data.userId);
    const currentlyAdmin = (currentRoles ?? []).some((row) => row.role === "admin");
    if (currentlyAdmin && data.role !== "admin") {
      const { count } = await context.supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
      if ((count ?? 0) <= 1) throw new Error("The magazine needs at least one administrator");
    }

    const { error: insertError } = await context.supabase.from("user_roles").upsert(
      { user_id: data.userId, role: data.role },
      { onConflict: "user_id,role" },
    );
    if (insertError) throw new Error("Could not update this team member");
    const { error: cleanupError } = await context.supabase.from("user_roles").delete()
      .eq("user_id", data.userId)
      .neq("role", data.role);
    if (cleanupError) throw new Error("Could not finish updating this team member");
    return { success: true };
  });