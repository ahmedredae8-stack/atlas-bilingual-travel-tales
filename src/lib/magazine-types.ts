export type MagazineLocale = "ar" | "en";
export type MagazineRole = "admin" | "editor" | "author";
export type ArticleStatus = "draft" | "in_review" | "scheduled" | "published" | "archived";

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string; level?: 2 | 3 }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "link"; url: string; label: string }
  | { type: "image"; path: string; alt: string; caption?: string; url?: string }
  | { type: "callout"; text: string; title?: string }
  | { type: "divider" };

export interface MagazineSettings {
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  logoUrl: string | null;
}

export interface PublicAuthor {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string;
}

export interface PublicStory {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  categoryAr: string;
  categoryEn: string;
  coverUrl: string | null;
  coverAltAr: string;
  coverAltEn: string;
  author: PublicAuthor;
  readingMinutes: number;
  featured: boolean;
  publishedAt: string;
  contentAr: ContentBlock[];
  contentEn: ContentBlock[];
  seoTitleAr: string;
  seoTitleEn: string;
  seoDescriptionAr: string;
  seoDescriptionEn: string;
  viewCount?: number;
}

export interface MagazinePublication {
  settings: MagazineSettings;
  stories: PublicStory[];
}

export interface WriterProfile extends PublicAuthor {
  role: MagazineRole;
  articleCount: number;
  stories: PublicStory[];
}

export interface JoinRequest {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  requestedRole: "author" | "editor";
  bio: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface StudioArticleItem {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  categoryAr: string;
  categoryEn: string;
  coverPath: string | null;
  coverUrl: string | null;
  coverAltAr: string;
  coverAltEn: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  status: ArticleStatus;
  featured: boolean;
  readingMinutes: number;
  publishedAt: string | null;
  scheduledFor: string | null;
  viewCount: number;
  contentAr: ContentBlock[];
  contentEn: ContentBlock[];
  seoTitleAr: string;
  seoTitleEn: string;
  seoDescriptionAr: string;
  seoDescriptionEn: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioOverview {
  userRole: MagazineRole | null;
  canManageTeam: boolean;
  canPublish: boolean;
  articles: StudioArticleItem[];
  team: Array<{
    userId: string;
    email: string;
    fullName: string;
    role: MagazineRole;
    avatarUrl: string | null;
    bio: string | null;
  }>;
  joinRequests: JoinRequest[];
  totalViews: number;
  settings: MagazineSettings;
}
