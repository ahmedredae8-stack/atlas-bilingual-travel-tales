import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileEdit,
  FilePlus2,
  Globe2,
  Heading,
  Image as ImageIcon,
  Layout,
  Link2,
  LogOut,
  Minus,
  Quote,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMagazineAuth } from "@/lib/magazine-auth";
import {
  deleteStudioArticle,
  generateArticleMetadataAI,
  loadStudioData,
  reviewJoinRequest,
  saveStudioArticle,
  updateMagazineSettings,
  updateProfile,
  updateTeamMemberRole,
} from "@/lib/magazine.functions";
import type {
  ArticleStatus,
  ContentBlock,
  MagazineRole,
  StudioArticleItem,
  StudioOverview,
} from "@/lib/magazine-types";

export const Route = createFileRoute("/studio")({
  component: StudioPage,
});

type StudioTab = "articles" | "editor" | "team" | "requests" | "settings";

const TEMPLATES = [
  {
    title: "رحلة استكشاف صحراوية وتخييم فاخر",
    categoryAr: "مغامرات وصحراء",
    categoryEn: "Desert & Adventures",
    blocks: [
      { type: "paragraph", text: "بين تموجات الرمال الذهبية وسكون الأفق الممتد، تنبض الصحراء بسحر استثنائي يأسر الحواس..." },
      { type: "heading", text: "سكون المساء تحت نجوم الصحراء", level: 2 },
      { type: "paragraph", text: "مع مغيب الشمس، تتحول الكثبان إلى لوحة من الظلال الأرجوانية، وتبدأ تجربة التخييم الهادئ..." },
      { type: "quote", text: "الصحراء ليست فراغاً، بل ملاذ الروح وسكون الأفكار.", attribution: "رحالة المجلة" },
      { type: "callout", title: "نصيحة مسافر", text: "أفضل أوقات التخييم من نوفمبر حتى مارس حيث تعتدل درجات الحرارة نهاراً وتصفو السماء ليلاً." },
    ] as ContentBlock[],
  },
  {
    title: "جولة تاريخية في الأزقة العتيقة والمباني التراثية",
    categoryAr: "تراث وثقافة",
    categoryEn: "Heritage & Culture",
    blocks: [
      { type: "paragraph", text: "تنطق الجدران العتيقة والرواشين الخشبية المحفورة بحكايات قرون مضت من التجارة والحضارة..." },
      { type: "heading", text: "أسرار العمارة ورائحة البخور", level: 2 },
      { type: "paragraph", text: "أثناء تجولك بين الأزقة الضيقة، تلتقي بأصحاب المتاجر التقليدية وتسمع صدى التاريخ في كل زاوية..." },
      { type: "divider" },
    ] as ContentBlock[],
  },
];

function StudioPage() {
  const { user, ready, token, signIn, signUp, signOut } = useMagazineAuth();

  const [authMode, setAuthMode] = useState<"login" | "signup" | "join">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authBio, setAuthBio] = useState("");
  const [authRequestedRole, setAuthRequestedRole] = useState<"author" | "editor">("author");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<StudioTab>("articles");
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overview, setOverview] = useState<StudioOverview | null>(null);

  const [articleSearch, setArticleSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [excerptAr, setExcerptAr] = useState("");
  const [excerptEn, setExcerptEn] = useState("");
  const [categoryAr, setCategoryAr] = useState("وجهات وسياحة");
  const [categoryEn, setCategoryEn] = useState("Destinations & Travel");
  const [coverPath, setCoverPath] = useState("");
  const [coverAltAr, setCoverAltAr] = useState("");
  const [coverAltEn, setCoverAltEn] = useState("");
  const [status, setStatus] = useState<ArticleStatus>("draft");
  const [featured, setFeatured] = useState(false);
  const [readingMinutes, setReadingMinutes] = useState(4);
  const [scheduledFor, setScheduledFor] = useState("");
  const [contentAr, setContentAr] = useState<ContentBlock[]>([
    { type: "paragraph", text: "اكتب مقدمة المقال هنا بأسلوب استكشافي مشوق..." },
  ]);
  const [contentEn, setContentEn] = useState<ContentBlock[]>([
    { type: "paragraph", text: "Start writing the story introduction here in an engaging style..." },
  ]);
  const [activeLocaleTab, setActiveLocaleTab] = useState<"ar" | "en">("ar");
  const [seoTitleAr, setSeoTitleAr] = useState("");
  const [seoTitleEn, setSeoTitleEn] = useState("");
  const [seoDescriptionAr, setSeoDescriptionAr] = useState("");
  const [seoDescriptionEn, setSeoDescriptionEn] = useState("");

  const [previewMode, setPreviewMode] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");

  const [settingsNameAr, setSettingsNameAr] = useState("");
  const [settingsNameEn, setSettingsNameEn] = useState("");
  const [settingsTaglineAr, setSettingsTaglineAr] = useState("");
  const [settingsTaglineEn, setSettingsTaglineEn] = useState("");
  const [profileFullName, setProfileFullName] = useState("");
  const [profileBio, setProfileBio] = useState("");

  const authHeader = useMemo(() => (token ? `Bearer ${token}` : ""), [token]);

  const refreshData = async () => {
    if (!authHeader) return;
    setLoadingOverview(true);
    try {
      const data = await loadStudioData({ data: { authHeader } });
      setOverview(data);
      setSettingsNameAr(data.settings.nameAr);
      setSettingsNameEn(data.settings.nameEn);
      setSettingsTaglineAr(data.settings.taglineAr);
      setSettingsTaglineEn(data.settings.taglineEn);
    } catch {
      // ignore
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (user && token) {
      void refreshData();
    }
  }, [user, token]);

  const currentContent = activeLocaleTab === "ar" ? contentAr : contentEn;
  const wordCount = useMemo(() => {
    return currentContent.reduce((sum, b) => {
      const text = "text" in b ? b.text : "";
      return sum + (text ? text.trim().split(/\s+/).filter(Boolean).length : 0);
    }, 0);
  }, [currentContent]);

  useEffect(() => {
    const mins = Math.max(1, Math.ceil(wordCount / 180));
    setReadingMinutes(mins);
  }, [wordCount]);

    const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    setAuthLoading(true);

    try {
      if (authMode === "login") {
        const { error } = await signIn(authEmail, authPassword);
        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            setAuthError("بيانات الدخول غير صحيحة، أو أن البريد لم يُؤكد بعد في Supabase.");
          } else if (error.message.includes("Email not confirmed")) {
            setAuthError("البريد الإلكتروني غير مؤكد. يرجى تشغيل أمر SQL لتأكيده.");
          } else {
            setAuthError(error.message || "فشل تسجيل الدخول. يرجى التحقق من البيانات.");
          }
        }
      } else if (authMode === "signup") {
        const { error } = await signUp(authEmail, authPassword, authFullName);
        if (error) {
          if (error.message.includes("User already registered")) {
            setAuthError("هذا البريد مسجل بالفعل، يمكنك تسجيل الدخول مباشرة.");
          } else if (error.message.includes("rate limit")) {
            setAuthError("تم تجاوز حد إرسال الرسائل مؤقتاً. يُرجى تعطيل Confirm email في Supabase.");
          } else {
            setAuthError(error.message);
          }
        } else {
          setAuthSuccess("تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.");
        }
      } else if (authMode === "join") {
        const { error } = await signUp(authEmail, authPassword, authFullName);
        if (error) {
          setAuthError(error.message);
        } else {
          setAuthSuccess("تم إنشاء الحساب بنجاح! تم تسجيل طلب انضمامك إلى فريق التحرير.");
        }
      }
    } catch (err: any) {
      setAuthError(err.message || "حدث خطأ غير متوقع");
    } finally {
      setAuthLoading(false);
    }
  };

  const startNewArticle = () => {
    setEditingId(null);
    setSlug(`story-${Date.now().toString().slice(-4)}`);
    setTitleAr("");
    setTitleEn("");
    setExcerptAr("");
    setExcerptEn("");
    setCategoryAr("وجهات وسياحة");
    setCategoryEn("Destinations & Travel");
    setCoverPath("");
    setCoverAltAr("");
    setCoverAltEn("");
    setStatus("draft");
    setFeatured(false);
    setScheduledFor("");
    setContentAr([{ type: "paragraph", text: "" }]);
    setContentEn([{ type: "paragraph", text: "" }]);
    setSeoTitleAr("");
    setSeoTitleEn("");
    setSeoDescriptionAr("");
    setSeoDescriptionEn("");
    setSaveNotice("");
    setActiveTab("editor");
  };

  const editArticle = (art: StudioArticleItem) => {
    setEditingId(art.id);
    setSlug(art.slug);
    setTitleAr(art.titleAr);
    setTitleEn(art.titleEn);
    setExcerptAr(art.excerptAr);
    setExcerptEn(art.excerptEn);
    setCategoryAr(art.categoryAr);
    setCategoryEn(art.categoryEn);
    setCoverPath(art.coverPath || "");
    setCoverAltAr(art.coverAltAr || "");
    setCoverAltEn(art.coverAltEn || "");
    setStatus(art.status);
    setFeatured(art.featured);
    setReadingMinutes(art.readingMinutes);
    setScheduledFor(art.scheduledFor || "");
    setContentAr(art.contentAr.length > 0 ? art.contentAr : [{ type: "paragraph", text: "" }]);
    setContentEn(art.contentEn.length > 0 ? art.contentEn : [{ type: "paragraph", text: "" }]);
    setSeoTitleAr(art.seoTitleAr || "");
    setSeoTitleEn(art.seoTitleEn || "");
    setSeoDescriptionAr(art.seoDescriptionAr || "");
    setSeoDescriptionEn(art.seoDescriptionEn || "");
    setSaveNotice("");
    setActiveTab("editor");
  };

  const handleSaveArticle = async () => {
    if (!authHeader) return;
    setSaveLoading(true);
    setSaveNotice("");

    try {
      const res = await saveStudioArticle({
        data: {
          authHeader,
          article: {
            id: editingId || undefined,
            slug: slug.trim() || `story-${Date.now()}`,
            titleAr: titleAr.trim() || "مسودة بدون عنوان",
            titleEn: titleEn.trim() || "Untitled Draft",
            excerptAr: excerptAr.trim() || titleAr.slice(0, 100),
            excerptEn: excerptEn.trim() || titleEn.slice(0, 100),
            categoryAr,
            categoryEn,
            coverPath: coverPath.trim() || null,
            coverAltAr,
            coverAltEn,
            status,
            featured,
            readingMinutes,
            scheduledFor: scheduledFor || null,
            contentAr,
            contentEn,
            seoTitleAr,
            seoTitleEn,
            seoDescriptionAr,
            seoDescriptionEn,
          },
        },
      });

      if (res.success) {
        setSaveNotice("تم حفظ المقال بنجاح!");
        if (!editingId && res.id) setEditingId(res.id);
        await refreshData();
      }
    } catch (err: any) {
      setSaveNotice(`تعذر الحفظ: ${err.message}`);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المقال نهائياً؟")) return;
    if (!authHeader) return;
    try {
      await deleteStudioArticle({ data: { authHeader, articleId: id } });
      if (editingId === id) setActiveTab("articles");
      await refreshData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const runAiGeneration = async () => {
    if (!authHeader) return;
    const fullDraft = currentContent
      .map((b) => ("text" in b ? b.text : ""))
      .join("\n\n");

    if (!fullDraft.trim() && !titleAr.trim()) {
      alert("يرجى كتابة نص في المسودة أولاً ليتمكن الذكاء الاصطناعي من تحليله وتوليد العناوين والملخصات!");
      return;
    }

    setIsAiGenerating(true);
    try {
      const generated = await generateArticleMetadataAI({
        data: {
          authHeader,
          draftText: fullDraft || titleAr,
          title: titleAr || titleEn,
          category: categoryAr,
        },
      });

      if (generated) {
        if (generated.titleAr) setTitleAr(generated.titleAr);
        if (generated.titleEn) setTitleEn(generated.titleEn);
        if (generated.excerptAr) setExcerptAr(generated.excerptAr);
        if (generated.excerptEn) setExcerptEn(generated.excerptEn);
        if (generated.slug) setSlug(generated.slug);
        if (generated.seoTitleAr) setSeoTitleAr(generated.seoTitleAr);
        if (generated.seoTitleEn) setSeoTitleEn(generated.seoTitleEn);
        if (generated.seoDescriptionAr) setSeoDescriptionAr(generated.seoDescriptionAr);
        if (generated.seoDescriptionEn) setSeoDescriptionEn(generated.seoDescriptionEn);
        if (generated.categoryAr) setCategoryAr(generated.categoryAr);
        if (generated.categoryEn) setCategoryEn(generated.categoryEn);
        setSaveNotice("✨ تم توليد العناوين والملخص ووصف الـ SEO بالذكاء الاصطناعي بنجاح!");
      }
    } catch (err: any) {
      alert(`خطأ الذكاء الاصطناعي: ${err.message}`);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const updateBlock = (index: number, updated: ContentBlock) => {
    const setter = activeLocaleTab === "ar" ? setContentAr : setContentEn;
    setter((prev) => {
      const next = [...prev];
      next[index] = updated;
      return next;
    });
  };

  const removeBlock = (index: number) => {
    const setter = activeLocaleTab === "ar" ? setContentAr : setContentEn;
    setter((prev) => prev.filter((_, i) => i !== index));
  };

  const moveBlock = (index: number, direction: "up" | "down") => {
    const setter = activeLocaleTab === "ar" ? setContentAr : setContentEn;
    setter((prev) => {
      const next = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const addBlock = (type: ContentBlock["type"]) => {
    const setter = activeLocaleTab === "ar" ? setContentAr : setContentEn;
    let newBlock: ContentBlock;
    switch (type) {
      case "paragraph":
        newBlock = { type: "paragraph", text: "" };
        break;
      case "heading":
        newBlock = { type: "heading", text: "", level: 2 };
        break;
      case "quote":
        newBlock = { type: "quote", text: "", attribution: "" };
        break;
      case "callout":
        newBlock = { type: "callout", text: "", title: "معلومة هامة" };
        break;
      case "divider":
        newBlock = { type: "divider" };
        break;
      case "link":
        newBlock = { type: "link", url: "https://", label: "رابط خارجي" };
        break;
      case "image":
        newBlock = { type: "image", path: "", alt: "وصف الصورة", caption: "" };
        break;
    }
    setter((prev) => [...prev, newBlock]);
  };

  const applyTemplate = (t: (typeof TEMPLATES)[0]) => {
    if (!confirm("هل ترغب في تطبيق هذا النموذج الفاخر على المسودة الحالية؟")) return;
    setTitleAr(t.title);
    setCategoryAr(t.categoryAr);
    setCategoryEn(t.categoryEn);
    setContentAr(t.blocks);
  };

  const filteredArticles = useMemo(() => {
    if (!overview?.articles) return [];
    return overview.articles.filter((art) => {
      const matchSearch =
        !articleSearch ||
        art.titleAr.toLowerCase().includes(articleSearch.toLowerCase()) ||
        art.titleEn.toLowerCase().includes(articleSearch.toLowerCase()) ||
        art.slug.toLowerCase().includes(articleSearch.toLowerCase());
      const matchStatus = statusFilter === "all" || art.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [overview?.articles, articleSearch, statusFilter]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <RefreshCw className="h-6 w-6 animate-spin text-editorial-teal-deep" />
      </div>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-editorial-sand/40 py-12 px-4 flex flex-col justify-center items-center" dir="rtl">
        <div className="w-full max-w-md bg-card rounded-[2rem] border border-border shadow-2xl p-8 backdrop-blur-xl">
          <div className="text-center mb-8">
            <Link to="/" className="inline-block mb-3">
              <img src="/brand/logo.png" alt="Tourism Today" className="h-14 w-auto mx-auto object-contain drop-shadow" />
            </Link>
            <h1 className="font-display text-2xl font-bold text-foreground">استوديو وغرفة التحرير</h1>
            <p className="text-sm text-muted-foreground mt-1">المنصة الشاملة لكتاب ومحرري مجلة السياحة اليوم</p>
          </div>

          <div className="flex rounded-full bg-muted p-1 mb-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 py-2 rounded-full transition-all ${
                authMode === "login" ? "bg-card text-foreground shadow" : "text-muted-foreground"
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={`flex-1 py-2 rounded-full transition-all ${
                authMode === "signup" ? "bg-card text-foreground shadow" : "text-muted-foreground"
              }`}
            >
              إنشاء حساب
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("join")}
              className={`flex-1 py-2 rounded-full transition-all ${
                authMode === "join" ? "bg-card text-foreground shadow" : "text-muted-foreground"
              }`}
            >
              طلب انضمام
            </button>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
              {authError}
            </div>
          )}
          {authSuccess && (
            <div className="mb-4 rounded-xl bg-editorial-teal/20 border border-editorial-teal/40 p-3 text-xs text-editorial-teal-deep">
              {authSuccess}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode !== "login" && (
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">الاسم الكامل</label>
                <Input
                  required
                  value={authFullName}
                  onChange={(e) => setAuthFullName(e.target.value)}
                  placeholder="مثال: أحمد عبد الله"
                  className="rounded-xl"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">البريد الإلكتروني</label>
              <Input
                required
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="editor@tourismtoday.com"
                className="rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">كلمة المرور</label>
              <Input
                required
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="rounded-xl"
              />
            </div>

            {authMode === "join" && (
              <>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">الرتبة المطلوبة</label>
                  <select
                    value={authRequestedRole}
                    onChange={(e) => setAuthRequestedRole(e.target.value as any)}
                    className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground"
                  >
                    <option value="author">كاتب محتوى (Author)</option>
                    <option value="editor">محرر ومشرف (Editor)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">نبذة عن خبرتك وكتاباتك</label>
                  <Textarea
                    value={authBio}
                    onChange={(e) => setAuthBio(e.target.value)}
                    placeholder="اكتب نبذة مختصرة وروابط لبعض أعمالك أو اهتماماتك السياحية..."
                    className="rounded-xl text-xs"
                    rows={3}
                  />
                </div>
              </>
            )}

            <Button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-editorial-teal text-editorial-ink font-semibold hover:bg-editorial-teal/90"
            >
              {authLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : authMode === "login" ? (
                "دخول إلى الاستوديو"
              ) : authMode === "signup" ? (
                "إنشاء الحساب"
              ) : (
                "تقديم طلب الانضمام"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
              ← العودة إلى واجهة المجلة الرئيسية
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col" dir="rtl">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-8 py-3">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src="/brand/logo.png" alt="Tourism Today" className="h-10 w-auto object-contain" />
              <span className="font-display font-bold text-lg hidden sm:inline">غرفة التحرير</span>
            </Link>
            <span className="rounded-full bg-editorial-teal/20 px-3 py-1 text-xs font-semibold text-editorial-teal-deep">
              {overview?.userRole === "admin"
                ? "مدير المنصة (Admin)"
                : overview?.userRole === "editor"
                ? "محرر ومشرف (Editor)"
                : "كاتب (Author)"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={startNewArticle}
              className="gap-1.5 rounded-full border-editorial-teal/50 bg-editorial-teal/10 text-editorial-teal-deep font-semibold hover:bg-editorial-teal/20"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>مقال جديد</span>
            </Button>

            <Button asChild variant="ghost" size="sm" className="rounded-full hidden md:inline-flex">
              <Link to="/">
                <Globe2 className="h-4 w-4 me-1" />
                عرض المجلة
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => signOut()}
              title="تسجيل الخروج"
              className="rounded-full text-muted-foreground hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="border-b border-border bg-card px-4 sm:px-8">
        <div className="mx-auto flex max-w-[1500px] gap-2 overflow-x-auto py-2">
          <button
            type="button"
            onClick={() => setActiveTab("articles")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "articles"
                ? "bg-editorial-ink text-editorial-on-ink"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <Layout className="h-4 w-4" />
            <span>المقالات</span>
            {overview?.articles && (
              <span className="rounded-full bg-muted-foreground/30 px-2 py-0.5 text-xs">
                {overview.articles.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("editor")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "editor"
                ? "bg-editorial-ink text-editorial-on-ink"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <FileEdit className="h-4 w-4" />
            <span>محرر المقال {editingId ? "(قيد التعديل)" : "(جديد)"}</span>
          </button>

          {overview?.canManageTeam && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab("team")}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === "team"
                    ? "bg-editorial-ink text-editorial-on-ink"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Users className="h-4 w-4" />
                <span>الفريق والصلاحيات</span>
                <span className="rounded-full bg-muted-foreground/30 px-2 py-0.5 text-xs">
                  {overview.team.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === "requests"
                    ? "bg-editorial-ink text-editorial-on-ink"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>طلبات الانضمام</span>
                {overview.joinRequests.filter((r) => r.status === "pending").length > 0 && (
                  <span className="rounded-full bg-editorial-teal text-editorial-ink px-2 py-0.5 text-xs font-bold">
                    {overview.joinRequests.filter((r) => r.status === "pending").length}
                  </span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "settings"
                ? "bg-editorial-ink text-editorial-on-ink"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>هوية المجلة والملف الشخصي</span>
          </button>
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-[1500px] p-4 sm:p-8">
        {activeTab === "articles" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">إجمالي القراءات والمشاهدات</span>
                  <Eye className="h-4 w-4 text-editorial-teal-deep" />
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-foreground">
                  {overview?.totalViews ?? 0}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">تتبع خصوصي خفيف دون جمع بيانات شخصية</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">المقالات المنشورة</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-foreground">
                  {overview?.articles.filter((a) => a.status === "published").length ?? 0}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">متاحة للقراء في الواجهة العامة</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">بانتظار المراجعة والنشر</span>
                  <Clock className="h-4 w-4 text-amber-500" />
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-foreground">
                  {overview?.articles.filter((a) => a.status === "in_review" || a.status === "draft").length ?? 0}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">مسودات ومقالات مرفوعة للمشرفين</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">أعضاء الفريق والكتّاب</span>
                  <Users className="h-4 w-4 text-indigo-500" />
                </div>
                <div className="mt-3 font-display text-3xl font-bold text-foreground">
                  {overview?.team.length || 1}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">مشرفون، محررون، ومؤلفون نشطون</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border">
              <div className="relative w-full sm:w-80">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={articleSearch}
                  onChange={(e) => setArticleSearch(e.target.value)}
                  placeholder="بحث في العناوين والرابط..."
                  className="ps-9 rounded-xl h-10 text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                {["all", "published", "in_review", "draft", "scheduled", "archived"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      statusFilter === st
                        ? "bg-editorial-ink text-editorial-on-ink"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st === "all"
                      ? "الكل"
                      : st === "published"
                      ? "منشور"
                      : st === "in_review"
                      ? "قيد المراجعة"
                      : st === "draft"
                      ? "مسودة"
                      : st === "scheduled"
                      ? "مجدول"
                      : "مؤرشف"}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="p-4 text-start font-semibold">المقال</th>
                      <th className="p-4 text-start font-semibold">التصنيف</th>
                      <th className="p-4 text-start font-semibold">الكاتب</th>
                      <th className="p-4 text-start font-semibold">الحالة</th>
                      <th className="p-4 text-start font-semibold">القراءات</th>
                      <th className="p-4 text-start font-semibold">تاريخ التحديث</th>
                      <th className="p-4 text-end font-semibold">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredArticles.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-muted-foreground">
                          لا توجد مقالات مطابقة للمعايير المحددة.
                        </td>
                      </tr>
                    ) : (
                      filteredArticles.map((art) => (
                        <tr key={art.id} className="hover:bg-muted/30 transition-colors">
                          <td className="p-4">
                            <div className="font-semibold text-foreground text-sm line-clamp-1">{art.titleAr}</div>
                            <div className="text-muted-foreground text-xs line-clamp-1 mt-0.5">{art.titleEn}</div>
                            <div className="text-[10px] text-editorial-teal-deep font-mono mt-0.5">/{art.slug}</div>
                          </td>
                          <td className="p-4">
                            <span className="rounded-full bg-editorial-sand px-2.5 py-1 text-xs">
                              {art.categoryAr}
                            </span>
                          </td>
                          <td className="p-4 font-medium text-foreground">{art.authorName}</td>
                          <td className="p-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                art.status === "published"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : art.status === "in_review"
                                  ? "bg-amber-100 text-amber-800"
                                  : art.status === "draft"
                                  ? "bg-slate-100 text-slate-800"
                                  : art.status === "scheduled"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {art.status === "published"
                                ? "منشور"
                                : art.status === "in_review"
                                ? "قيد المراجعة"
                                : art.status === "draft"
                                ? "مسودة"
                                : art.status === "scheduled"
                                ? "مجدول"
                                : "مؤرشف"}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                              <Eye className="h-3 w-3 text-editorial-teal-deep" />
                              {art.viewCount}
                            </span>
                          </td>
                          <td className="p-4 text-muted-foreground">
                            {new Date(art.updatedAt).toLocaleDateString("ar-EG")}
                          </td>
                          <td className="p-4 text-end">
                            <div className="flex items-center justify-end gap-1.5">
                              {art.status === "published" && (
                                <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                                  <Link to="/stories/$slug" params={{ slug: art.slug }} target="_blank">
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Link>
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => editArticle(art)}
                                className="h-8 rounded-lg text-xs"
                              >
                                تحرير
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(art.id)}
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "editor" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card border border-border p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("articles")}
                  className="rounded-xl text-xs"
                >
                  ← العودة للمقالات
                </Button>
                <div>
                  <h2 className="font-display font-bold text-lg text-foreground">
                    {editingId ? "تحرير القصة السياحية" : "إنشاء قصة سياحية جديدة"}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span>{wordCount} كلمة</span>
                    <span>·</span>
                    <span>{readingMinutes} دقائق قراءة متوقعة</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  onClick={runAiGeneration}
                  disabled={isAiGenerating}
                  className="rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-semibold text-xs shadow-md hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5 me-1.5" />
                  {isAiGenerating ? "جاري التوليد بالذكاء الاصطناعي..." : "توليد العناوين والـ SEO بالذكاء الاصطناعي"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewMode(!previewMode)}
                  className="rounded-xl text-xs"
                >
                  <Eye className="h-3.5 w-3.5 me-1.5" />
                  {previewMode ? "وضع التحرير" : "معاينة حية"}
                </Button>

                <Button
                  type="button"
                  onClick={handleSaveArticle}
                  disabled={saveLoading}
                  className="rounded-xl bg-editorial-ink text-editorial-on-ink font-semibold text-xs"
                >
                  {saveLoading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5 me-1.5" />}
                  {status === "published" ? "نشر التعديلات" : "حفظ المسودة"}
                </Button>
              </div>
            </div>

            {saveNotice && (
              <div className="rounded-xl bg-editorial-teal/20 border border-editorial-teal/40 p-3 text-xs text-editorial-teal-deep flex items-center justify-between">
                <span>{saveNotice}</span>
                <button type="button" onClick={() => setSaveNotice("")}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-4">
              <span className="text-xs font-semibold text-muted-foreground block mb-2">
                قوالب استكشاف جاهزة ومصممة بأسلوب فاخر:
              </span>
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((tmpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyTemplate(tmpl)}
                    className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs text-foreground hover:border-editorial-teal transition-all shadow-sm"
                  >
                    + {tmpl.title}
                  </button>
                ))}
              </div>
            </div>

            {previewMode ? (
              <div className="rounded-[2rem] border border-border bg-card p-6 sm:p-12 shadow-xl">
                <div className="max-w-3xl mx-auto space-y-6">
                  <span className="rounded-full bg-editorial-teal/20 px-3 py-1 text-xs font-semibold text-editorial-teal-deep">
                    {categoryAr}
                  </span>
                  <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
                    {titleAr || "عنوان المقال الرئيسي"}
                  </h1>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    {excerptAr || "ملخص المقال المشوق يظهر هنا..."}
                  </p>
                  {coverPath && (
                    <img src={coverPath} alt={coverAltAr} className="rounded-2xl w-full aspect-video object-cover" />
                  )}
                  <div className="space-y-4 pt-4 border-t border-border">
                    {contentAr.map((block, idx) => {
                      if (block.type === "paragraph") return <p key={idx} className="leading-8 text-base">{block.text}</p>;
                      if (block.type === "heading") return <h2 key={idx} className="font-display text-2xl font-bold mt-6">{block.text}</h2>;
                      if (block.type === "quote")
                        return (
                          <blockquote key={idx} className="border-s-4 border-editorial-teal ps-4 my-4 italic">
                            <p>{block.text}</p>
                            {block.attribution && <cite className="block text-xs not-italic text-muted-foreground mt-1">— {block.attribution}</cite>}
                          </blockquote>
                        );
                      if (block.type === "callout")
                        return (
                          <div key={idx} className="rounded-2xl border border-editorial-teal/40 bg-editorial-sand/60 p-4">
                            {block.title && <h4 className="font-bold text-sm text-editorial-teal-deep">{block.title}</h4>}
                            <p className="text-xs leading-6 mt-1">{block.text}</p>
                          </div>
                        );
                      if (block.type === "divider") return <hr key={idx} className="my-6 border-border" />;
                      return null;
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <button
                      type="button"
                      onClick={() => setActiveLocaleTab("ar")}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                        activeLocaleTab === "ar"
                          ? "bg-editorial-ink text-editorial-on-ink"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      المحتوى العربي (العربية)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLocaleTab("en")}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                        activeLocaleTab === "en"
                          ? "bg-editorial-ink text-editorial-on-ink"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      English Edition
                    </button>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    {activeLocaleTab === "ar" ? (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-foreground mb-1">
                            عنوان المقال (باللغة العربية)
                          </label>
                          <Input
                            value={titleAr}
                            onChange={(e) => setTitleAr(e.target.value)}
                            placeholder="مثال: أسرار مسفاة العبريين وسكون البيوت الطينية"
                            className="font-display text-lg font-bold rounded-xl h-12"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-foreground mb-1">
                            الملخص والمقدمة المختصرة
                          </label>
                          <Textarea
                            value={excerptAr}
                            onChange={(e) => setExcerptAr(e.target.value)}
                            placeholder="ملخص جذاب يظهر على بطاقة المقال وفي نتائج البحث..."
                            rows={3}
                            className="rounded-xl text-sm"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-foreground mb-1">
                            Article Title (English)
                          </label>
                          <Input
                            value={titleEn}
                            onChange={(e) => setTitleEn(e.target.value)}
                            placeholder="e.g. Secrets of Misfat Al Abriyeen and Mud Architecture"
                            className="font-display text-lg font-bold rounded-xl h-12"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-foreground mb-1">
                            Excerpt / Subtitle (English)
                          </label>
                          <Textarea
                            value={excerptEn}
                            onChange={(e) => setExcerptEn(e.target.value)}
                            placeholder="An engaging hook describing the travel story..."
                            rows={3}
                            className="rounded-xl text-sm"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-base text-foreground">
                        كتل وتنسيقات المحتوى ({activeLocaleTab === "ar" ? "العربية" : "الإنجليزية"})
                      </h3>
                      <span className="text-xs text-muted-foreground">{currentContent.length} كتل نصية ومصورة</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-muted/50 border border-border">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("paragraph")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <AlignLeft className="h-3.5 w-3.5" /> فقرة
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("heading")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <Heading className="h-3.5 w-3.5" /> عنوان فرعي
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("quote")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <Quote className="h-3.5 w-3.5" /> اقتباس بارز
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("callout")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> مربع تمييز (Callout)
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("image")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <ImageIcon className="h-3.5 w-3.5" /> صورة داخلية
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("link")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <Link2 className="h-3.5 w-3.5" /> رابط خارجي
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => addBlock("divider")}
                        className="h-8 rounded-lg text-xs gap-1"
                      >
                        <Minus className="h-3.5 w-3.5" /> فاصل زخرفي
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {currentContent.map((block, idx) => (
                        <div
                          key={idx}
                          className="group relative rounded-xl border border-border bg-background p-3.5 shadow-sm space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border/60 pb-2">
                            <span className="font-medium text-foreground">
                              {block.type === "paragraph"
                                ? "فقرة نصية"
                                : block.type === "heading"
                                ? "عنوان فرعي (H2)"
                                : block.type === "quote"
                                ? "اقتباس فاخر"
                                : block.type === "callout"
                                ? "مربع تمييز ونصيحة"
                                : block.type === "image"
                                ? "صورة توضيحية"
                                : block.type === "link"
                                ? "رابط ومصدر"
                                : "فاصل أفقي"}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, "up")}
                                disabled={idx === 0}
                                className="h-6 w-6 grid place-items-center rounded hover:bg-muted disabled:opacity-30"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, "down")}
                                disabled={idx === currentContent.length - 1}
                                className="h-6 w-6 grid place-items-center rounded hover:bg-muted disabled:opacity-30"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeBlock(idx)}
                                className="h-6 w-6 grid place-items-center rounded text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {block.type === "paragraph" && (
                            <Textarea
                              value={block.text}
                              onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                              placeholder="اكتب تفاصيل الفقرة بأسلوب سردي مشوق..."
                              rows={3}
                              className="rounded-lg text-xs leading-6"
                            />
                          )}

                          {block.type === "heading" && (
                            <Input
                              value={block.text}
                              onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                              placeholder="نص العنوان الفرعي..."
                              className="font-display font-semibold rounded-lg text-sm"
                            />
                          )}

                          {block.type === "quote" && (
                            <div className="space-y-2">
                              <Textarea
                                value={block.text}
                                onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                                placeholder="نص الاقتباس الملهم..."
                                rows={2}
                                className="rounded-lg text-xs italic"
                              />
                              <Input
                                value={block.attribution || ""}
                                onChange={(e) => updateBlock(idx, { ...block, attribution: e.target.value })}
                                placeholder="صاحب الاقتباس (اختياري)..."
                                className="rounded-lg text-xs"
                              />
                            </div>
                          )}

                          {block.type === "callout" && (
                            <div className="space-y-2">
                              <Input
                                value={block.title || ""}
                                onChange={(e) => updateBlock(idx, { ...block, title: e.target.value })}
                                placeholder="عنوان صندوق التمييز (مثال: نصيحة رحالة)..."
                                className="rounded-lg text-xs font-semibold"
                              />
                              <Textarea
                                value={block.text}
                                onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                                placeholder="المحتوى البارز..."
                                rows={2}
                                className="rounded-lg text-xs"
                              />
                            </div>
                          )}

                          {block.type === "image" && (
                            <div className="space-y-2">
                              <Input
                                value={block.path}
                                onChange={(e) => updateBlock(idx, { ...block, path: e.target.value })}
                                placeholder="مسار الصورة أو الرابط (مثال: /alula-canyon.jpg أو رابط مباشر)..."
                                className="rounded-lg text-xs"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <Input
                                  value={block.alt}
                                  onChange={(e) => updateBlock(idx, { ...block, alt: e.target.value })}
                                  placeholder="النص البديل (Alt)..."
                                  className="rounded-lg text-xs"
                                />
                                <Input
                                  value={block.caption || ""}
                                  onChange={(e) => updateBlock(idx, { ...block, caption: e.target.value })}
                                  placeholder="تعليق أسفل الصورة..."
                                  className="rounded-lg text-xs"
                                />
                              </div>
                            </div>
                          )}

                          {block.type === "link" && (
                            <div className="grid grid-cols-2 gap-2">
                              <Input
                                value={block.label}
                                onChange={(e) => updateBlock(idx, { ...block, label: e.target.value })}
                                placeholder="نص الرابط الظاهر..."
                                className="rounded-lg text-xs"
                              />
                              <Input
                                value={block.url}
                                onChange={(e) => updateBlock(idx, { ...block, url: e.target.value })}
                                placeholder="https://example.com"
                                className="rounded-lg text-xs"
                              />
                            </div>
                          )}

                          {block.type === "divider" && (
                            <div className="py-2 text-center text-xs text-muted-foreground font-mono">
                              — — — فاصل زخرفي — — —
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    <h3 className="font-display font-bold text-base text-foreground">
                      إعدادات محركات البحث (SEO) والمعاينة
                    </h3>

                    <div className="rounded-xl bg-muted/40 p-3.5 border border-border text-xs space-y-1">
                      <span className="text-[10px] text-muted-foreground block font-mono">
                        معاينة كيفية ظهور المقال في Google:
                      </span>
                      <div className="text-blue-600 font-semibold text-sm hover:underline cursor-pointer">
                        {seoTitleAr || titleAr || "عنوان المقال على جوجل"}
                      </div>
                      <div className="text-emerald-700 text-[11px] font-mono">
                        https://tourismtoday.com/stories/{slug || "slug"}
                      </div>
                      <div className="text-muted-foreground line-clamp-2">
                        {seoDescriptionAr || excerptAr || "وصف المقال الذي يظهر أسفل العنوان في صفحة نتائج البحث..."}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          عنوان الـ SEO (عربي)
                        </label>
                        <Input
                          value={seoTitleAr}
                          onChange={(e) => setSeoTitleAr(e.target.value)}
                          placeholder="50-60 حرفاً"
                          className="rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          SEO Title (English)
                        </label>
                        <Input
                          value={seoTitleEn}
                          onChange={(e) => setSeoTitleEn(e.target.value)}
                          placeholder="50-60 characters"
                          className="rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          وصف الميتا (عربي)
                        </label>
                        <Textarea
                          value={seoDescriptionAr}
                          onChange={(e) => setSeoDescriptionAr(e.target.value)}
                          placeholder="140-160 حرفاً"
                          rows={2}
                          className="rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          Meta Description (English)
                        </label>
                        <Textarea
                          value={seoDescriptionEn}
                          onChange={(e) => setSeoDescriptionEn(e.target.value)}
                          placeholder="140-160 characters"
                          rows={2}
                          className="rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    <h4 className="font-display font-bold text-sm text-foreground">حالة النشر والجدولة</h4>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">حالة المقال</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as any)}
                        className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground font-semibold"
                      >
                        <option value="draft">مسودة (Draft)</option>
                        <option value="in_review">إرسال للمراجعة (In Review)</option>
                        {overview?.canPublish && <option value="scheduled">جدولة للنشر (Scheduled)</option>}
                        {overview?.canPublish && <option value="published">منشور للعامة (Published)</option>}
                        <option value="archived">مؤرشف (Archived)</option>
                      </select>
                    </div>

                    {status === "scheduled" && (
                      <div>
                        <label className="block text-xs font-medium text-muted-foreground mb-1">تاريخ ووقت النشر</label>
                        <Input
                          type="datetime-local"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                          className="rounded-xl text-xs"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <div>
                        <span className="block text-xs font-semibold text-foreground">قصة رئيسية مميزة (Lead)</span>
                        <span className="text-[10px] text-muted-foreground">تظهر في أعلى واجهة المجلة</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="h-4 w-4 rounded text-editorial-teal focus:ring-editorial-teal"
                      />
                    </div>

                    <div className="border-t border-border pt-3">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        رابط المقال (Slug)
                      </label>
                      <Input
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="kebab-case-slug"
                        className="rounded-xl text-xs font-mono"
                      />
                    </div>

                    <Button
                      type="button"
                      onClick={handleSaveArticle}
                      disabled={saveLoading}
                      className="w-full rounded-xl bg-editorial-teal text-editorial-ink font-bold text-xs hover:bg-editorial-teal/90 shadow"
                    >
                      {saveLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : "حفظ التغييرات الآن"}
                    </Button>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    <h4 className="font-display font-bold text-sm text-foreground">التصنيف والوجهة</h4>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        التصنيف (بالعربية)
                      </label>
                      <Input
                        value={categoryAr}
                        onChange={(e) => setCategoryAr(e.target.value)}
                        placeholder="مثال: واحات وتراث"
                        className="rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Category (English)
                      </label>
                      <Input
                        value={categoryEn}
                        onChange={(e) => setCategoryEn(e.target.value)}
                        placeholder="e.g. Oases & Heritage"
                        className="rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        وقت القراءة المقدر (دقائق)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        value={readingMinutes}
                        onChange={(e) => setReadingMinutes(Number(e.target.value))}
                        className="rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                    <h4 className="font-display font-bold text-sm text-foreground">صورة الغلاف</h4>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        مسار صورة الغلاف أو الرابط
                      </label>
                      <Input
                        value={coverPath}
                        onChange={(e) => setCoverPath(e.target.value)}
                        placeholder="/misfat-cover.jpg أو https://..."
                        className="rounded-xl text-xs font-mono"
                      />
                    </div>

                    {coverPath && (
                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-muted border border-border">
                        <img src={coverPath} alt={coverAltAr} className="h-full w-full object-cover" />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        النص البديل (عربي)
                      </label>
                      <Input
                        value={coverAltAr}
                        onChange={(e) => setCoverAltAr(e.target.value)}
                        placeholder="وصف المشهد للصم ومحركات البحث"
                        className="rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Cover Alt (English)
                      </label>
                      <Input
                        value={coverAltEn}
                        onChange={(e) => setCoverAltEn(e.target.value)}
                        placeholder="Descriptive image alt in English"
                        className="rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "team" && overview?.canManageTeam && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-foreground">فريق العمل والصلاحيات</h2>
                <p className="text-xs text-muted-foreground">تعيين المشرفين والكتاب وإدارة أدوار كل عضو</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
              <table className="w-full text-start text-xs">
                <thead className="bg-muted/60 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="p-4 text-start font-semibold">العضو</th>
                    <th className="p-4 text-start font-semibold">الرتبة الحالية</th>
                    <th className="p-4 text-start font-semibold">تغيير الصلاحية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {overview.team.map((member) => (
                    <tr key={member.userId} className="hover:bg-muted/30">
                      <td className="p-4">
                        <div className="font-semibold text-foreground text-sm">{member.fullName}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{member.userId}</div>
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            member.role === "admin"
                              ? "bg-purple-100 text-purple-800"
                              : member.role === "editor"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {member.role === "admin" ? "مدير (Admin)" : member.role === "editor" ? "محرر ومشرف (Editor)" : "كاتب (Author)"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <select
                            defaultValue={member.role}
                            onChange={async (e) => {
                              const newRole = e.target.value as MagazineRole;
                              if (confirm(`هل ترغب في تغيير رتبة ${member.fullName} إلى ${newRole}؟`)) {
                                try {
                                  await updateTeamMemberRole({
                                    data: { authHeader, targetUserId: member.userId, newRole },
                                  });
                                  await refreshData();
                                } catch (err: any) {
                                  alert(err.message);
                                }
                              }
                            }}
                            className="rounded-xl border border-border bg-background p-1.5 text-xs text-foreground"
                          >
                            <option value="author">كاتب (Author)</option>
                            <option value="editor">محرر ومشرف (Editor)</option>
                            <option value="admin">مدير المنصة (Admin)</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "requests" && overview?.canManageTeam && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display font-bold text-xl text-foreground">طلبات الانضمام للفريق</h2>
              <p className="text-xs text-muted-foreground">مراجعة طلبات الأشخاص الراغبين في الانضمام ككتّاب أو محررين</p>
            </div>

            <div className="space-y-4">
              {overview.joinRequests.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-12 text-center text-muted-foreground">
                  لا توجد طلبات انضمام حالياً.
                </div>
              ) : (
                overview.joinRequests.map((req) => (
                  <div key={req.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-base text-foreground">{req.fullName}</h4>
                        <p className="text-xs text-muted-foreground">{req.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-editorial-sand px-3 py-1 text-xs font-medium">
                          الرتبة المطلوبة: {req.requestedRole === "editor" ? "محرر" : "كاتب"}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            req.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : req.status === "rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {req.status === "approved" ? "تم القبول" : req.status === "rejected" ? "مرفوض" : "قيد الانتظار"}
                        </span>
                      </div>
                    </div>

                    {req.bio && (
                      <p className="rounded-xl bg-muted/40 p-3 text-xs leading-6 text-foreground border border-border">
                        {req.bio}
                      </p>
                    )}

                    {req.status === "pending" && (
                      <div className="flex items-center gap-2 pt-2 border-t border-border">
                        <Button
                          size="sm"
                          onClick={async () => {
                            await reviewJoinRequest({ data: { authHeader, requestId: req.id, decision: "approved" } });
                            await refreshData();
                          }}
                          className="rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700"
                        >
                          قبول الطلب وتعيين الرتبة
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await reviewJoinRequest({ data: { authHeader, requestId: req.id, decision: "rejected" } });
                            await refreshData();
                          }}
                          className="rounded-xl text-xs text-destructive hover:bg-destructive/10"
                        >
                          رفض الطلب
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="max-w-3xl space-y-8">
            {overview?.canManageTeam && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
                <h3 className="font-display font-bold text-lg text-foreground">هوية المجلة والشعارات</h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">اسم المجلة (عربي)</label>
                    <Input
                      value={settingsNameAr}
                      onChange={(e) => setSettingsNameAr(e.target.value)}
                      className="rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Magazine Name (English)</label>
                    <Input
                      value={settingsNameEn}
                      onChange={(e) => setSettingsNameEn(e.target.value)}
                      className="rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">الشعار اللفظي (عربي)</label>
                    <Input
                      value={settingsTaglineAr}
                      onChange={(e) => setSettingsTaglineAr(e.target.value)}
                      className="rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Tagline (English)</label>
                    <Input
                      value={settingsTaglineEn}
                      onChange={(e) => setSettingsTaglineEn(e.target.value)}
                      className="rounded-xl text-xs"
                    />
                  </div>
                </div>

                <Button
                  onClick={async () => {
                    await updateMagazineSettings({
                      data: {
                        authHeader,
                        nameAr: settingsNameAr,
                        nameEn: settingsNameEn,
                        taglineAr: settingsTaglineAr,
                        taglineEn: settingsTaglineEn,
                      },
                    });
                    alert("تم تحديث إعدادات المجلة بنجاح!");
                  }}
                  className="rounded-xl bg-editorial-teal text-editorial-ink font-semibold text-xs"
                >
                  حفظ هوية المجلة
                </Button>
              </div>
            )}

            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
              <h3 className="font-display font-bold text-lg text-foreground">الملف الشخصي للمحرر</h3>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">الاسم الكامل</label>
                <Input
                  value={profileFullName}
                  onChange={(e) => setProfileFullName(e.target.value)}
                  placeholder="اسمك الكامل كما سيظهر للقراء في المقالات..."
                  className="rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">النبذة التعريفية (Bio)</label>
                <Textarea
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  placeholder="نبذة عن خبرتك السياحية وكتاباتك..."
                  rows={3}
                  className="rounded-xl text-xs"
                />
              </div>
              <Button
                onClick={async () => {
                  await updateProfile({
                    data: {
                      authHeader,
                      fullName: profileFullName || user.email || "محرر",
                      bio: profileBio,
                    },
                  });
                  alert("تم تحديث ملفك الشخصي بنجاح!");
                }}
                className="rounded-xl bg-editorial-ink text-editorial-on-ink font-semibold text-xs"
              >
                تحديث ملفي الشخصي
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
