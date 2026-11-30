import type { ArticleStatus, MagazineRole } from "./magazine-types";

export function canPublishArticle(roles: MagazineRole[]) {
  return roles.includes("admin") || roles.includes("editor");
}

export function canManageTeam(roles: MagazineRole[]) {
  return roles.includes("admin");
}

export function canEditArticle(
  roles: MagazineRole[],
  userId: string,
  articleAuthorId: string,
  status: ArticleStatus,
) {
  if (canPublishArticle(roles)) return true;
  return roles.includes("author") && articleAuthorId === userId && (status === "draft" || status === "in_review");
}

export function isPublicAtTime(
  status: ArticleStatus,
  publishedAt: string | null,
  scheduledAt: string | null,
  now = new Date(),
) {
  if (status === "published") return true;
  if (status !== "scheduled" || !scheduledAt) return false;
  return new Date(scheduledAt).getTime() <= now.getTime();
}
