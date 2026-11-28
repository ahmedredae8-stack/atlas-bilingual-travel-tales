export type MagazineLocale = "ar" | "en";
export type MagazineRole = "admin" | "editor" | "author";
export type ArticleStatus = "draft" | "scheduled" | "published" | "archived";

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "link"; url: string; label: string }
  | { type: "image"; path: string; alt: string; caption?: string; url?: string };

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