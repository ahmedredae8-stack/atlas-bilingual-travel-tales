CREATE TYPE public.magazine_role AS ENUM ('admin', 'editor', 'author');
CREATE TYPE public.magazine_article_status AS ENUM ('draft', 'scheduled', 'published', 'archived');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT 'كاتب جديد',
  avatar_path text,
  bio text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.magazine_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.magazine_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.magazine_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.magazine_role) TO authenticated, service_role;

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  excerpt_ar text NOT NULL DEFAULT '',
  excerpt_en text NOT NULL DEFAULT '',
  content_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
  content_en jsonb NOT NULL DEFAULT '[]'::jsonb,
  category_ar text NOT NULL DEFAULT 'وجهات',
  category_en text NOT NULL DEFAULT 'Destinations',
  cover_path text,
  cover_alt_ar text NOT NULL DEFAULT '',
  cover_alt_en text NOT NULL DEFAULT '',
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  status public.magazine_article_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  scheduled_at timestamptz,
  reading_minutes integer NOT NULL DEFAULT 5,
  featured boolean NOT NULL DEFAULT false,
  seo_title_ar text NOT NULL DEFAULT '',
  seo_title_en text NOT NULL DEFAULT '',
  seo_description_ar text NOT NULL DEFAULT '',
  seo_description_en text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.magazine_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name_ar text NOT NULL DEFAULT 'رِحْلة',
  name_en text NOT NULL DEFAULT 'RIHLA',
  tagline_ar text NOT NULL DEFAULT 'مجلة تفتح لك العالم',
  tagline_en text NOT NULL DEFAULT 'A magazine for the way out there',
  logo_path text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id)
);
GRANT SELECT ON public.magazine_settings TO anon, authenticated;
GRANT UPDATE ON public.magazine_settings TO authenticated;
GRANT ALL ON public.magazine_settings TO service_role;
ALTER TABLE public.magazine_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are public" ON public.profiles
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Writers update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Admins update any profile" ON public.profiles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users read their own roles and admins read all" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Published articles are public" ON public.articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND published_at IS NOT NULL AND published_at <= now());
CREATE POLICY "Writers and editors read editorial articles" ON public.articles
  FOR SELECT TO authenticated
  USING (
    (author_id = auth.uid() AND public.has_role(auth.uid(), 'author'))
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Authors create drafts and editors create articles" ON public.articles
  FOR INSERT TO authenticated
  WITH CHECK (
    (author_id = auth.uid() AND status = 'draft' AND public.has_role(auth.uid(), 'author'))
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Authors edit own drafts and editors manage articles" ON public.articles
  FOR UPDATE TO authenticated
  USING (
    (author_id = auth.uid() AND status = 'draft' AND public.has_role(auth.uid(), 'author'))
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    (author_id = auth.uid() AND status = 'draft' AND public.has_role(auth.uid(), 'author'))
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Authors delete own drafts and editors manage articles" ON public.articles
  FOR DELETE TO authenticated
  USING (
    (author_id = auth.uid() AND status = 'draft' AND public.has_role(auth.uid(), 'author'))
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Magazine identity is public" ON public.magazine_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins update magazine identity" ON public.magazine_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_magazine_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_name text;
  assigned_role public.magazine_role;
BEGIN
  new_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'كاتب جديد'
  );
  INSERT INTO public.profiles (id, full_name, avatar_path)
  VALUES (NEW.id, new_name, NULLIF(NEW.raw_user_meta_data ->> 'avatar_url', ''))
  ON CONFLICT (id) DO NOTHING;

  IF lower(COALESCE(NEW.email, '')) = 'ahmedredag29@gmail.com' THEN
    assigned_role := 'admin'::public.magazine_role;
  ELSE
    assigned_role := 'author'::public.magazine_role;
  END IF;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, assigned_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

INSERT INTO public.profiles (id, full_name, avatar_path)
SELECT
  id,
  COALESCE(
    NULLIF(raw_user_meta_data ->> 'full_name', ''),
    NULLIF(raw_user_meta_data ->> 'name', ''),
    NULLIF(split_part(COALESCE(email, ''), '@', 1), ''),
    'كاتب جديد'
  ),
  NULLIF(raw_user_meta_data ->> 'avatar_url', '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
SELECT id, CASE WHEN lower(COALESCE(email, '')) = 'ahmedredag29@gmail.com'
  THEN 'admin'::public.magazine_role ELSE 'author'::public.magazine_role END
FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

CREATE TRIGGER on_magazine_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_magazine_signup();

INSERT INTO public.magazine_settings (id, name_ar, name_en, tagline_ar, tagline_en)
VALUES (1, 'رِحْلة', 'RIHLA', 'مجلة تفتح لك العالم', 'A magazine for the way out there')
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Writers can read their uploads and editors can read all" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'magazine-media'
    AND (
      split_part(name, '/', 1) = auth.uid()::text
      OR public.has_role(auth.uid(), 'editor')
      OR public.has_role(auth.uid(), 'admin')
    )
  );
CREATE POLICY "Writers upload to their own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'magazine-media'
    AND split_part(name, '/', 1) = auth.uid()::text
    AND (
      public.has_role(auth.uid(), 'author')
      OR public.has_role(auth.uid(), 'editor')
      OR public.has_role(auth.uid(), 'admin')
    )
  );
CREATE POLICY "Writers update their uploads and editors update all" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'magazine-media'
    AND (
      split_part(name, '/', 1) = auth.uid()::text
      OR public.has_role(auth.uid(), 'editor')
      OR public.has_role(auth.uid(), 'admin')
    )
  )
  WITH CHECK (
    bucket_id = 'magazine-media'
    AND (
      split_part(name, '/', 1) = auth.uid()::text
      OR public.has_role(auth.uid(), 'editor')
      OR public.has_role(auth.uid(), 'admin')
    )
  );
CREATE POLICY "Writers delete their uploads and editors delete all" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'magazine-media'
    AND (
      split_part(name, '/', 1) = auth.uid()::text
      OR public.has_role(auth.uid(), 'editor')
      OR public.has_role(auth.uid(), 'admin')
    )
  );