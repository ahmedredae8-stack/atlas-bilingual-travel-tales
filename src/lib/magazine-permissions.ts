import type { ArticleStatus, MagazineRole } from "@/lib/magazine-types";

export function canPublishArticle(roles: MagazineRole[]): boolean {
  return roles.includes("admin") || roles.includes("editor");
}

export function canEditArticle(
  roles: MagazineRole[],
  articleAuthorId: string,
  userId: string,
  status: ArticleStatus,
): boolean {
  if (canPublishArticle(roles)) return true;
  return roles.includes("author") && articleAuthorId === userId && status === "draft";
}

export function isPublicAtTime(
  status: ArticleStatus,
  publishedAt: string | null,
  scheduledAt: string | null,
  now: Date,
): boolean {
  if (status === "published") {
    return publishedAt !== null && new Date(publishedAt).getTime() <= now.getTime();
  }
  if (status === "scheduled") {
    return scheduledAt !== null && new Date(scheduledAt).getTime() <= now.getTime();
  }
  return false;
}