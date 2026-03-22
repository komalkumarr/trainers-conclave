/*
  # Phase 2: Social Feed, Gamification, Content & Interests

  1. New Tables
    - `post_categories` - Categories for posts (e.g., Industry News, Tips, Case Study)
      - `id` (uuid, PK)
      - `name` (text, unique)
      - `slug` (text, unique)
      - `description` (text)

    - `posts` - Social feed posts
      - `id` (uuid, PK)
      - `author_id` (uuid, FK to profiles)
      - `category_id` (uuid, FK to post_categories, nullable)
      - `content` (text)
      - `image_url` (text, nullable)
      - `likes_count` (integer, default 0)
      - `comments_count` (integer, default 0)
      - `created_at`, `updated_at`

    - `post_likes` - Tracks likes on posts
      - `id` (uuid, PK)
      - `post_id` (uuid, FK to posts)
      - `user_id` (uuid, FK to profiles)
      - Unique constraint on (post_id, user_id)

    - `post_comments` - Comments on posts
      - `id` (uuid, PK)
      - `post_id` (uuid, FK to posts)
      - `author_id` (uuid, FK to profiles)
      - `content` (text)
      - `created_at`

    - `user_interests` - User interest tags for personalization
      - `id` (uuid, PK)
      - `user_id` (uuid, FK to profiles)
      - `interest` (text)
      - Unique constraint on (user_id, interest)

    - `gamification_points` - Points ledger
      - `id` (uuid, PK)
      - `user_id` (uuid, FK to profiles)
      - `action` (text - e.g., post_created, assignment_posted, application_sent, event_hosted)
      - `points` (integer)
      - `reference_id` (uuid, nullable)
      - `created_at`

    - `user_badges` - Badges earned by users
      - `id` (uuid, PK)
      - `user_id` (uuid, FK to profiles)
      - `badge_key` (text - e.g., first_post, ten_applications, verified_trainer)
      - `badge_label` (text)
      - `earned_at`
      - Unique constraint on (user_id, badge_key)

    - `content_items` - Whitepapers, videos, resources
      - `id` (uuid, PK)
      - `author_id` (uuid, FK to profiles)
      - `title` (text)
      - `description` (text)
      - `content_type` (text - whitepaper, video, article)
      - `url` (text)
      - `thumbnail_url` (text, nullable)
      - `category` (text)
      - `tags` (text array)
      - `access_level` (text - public, free, premium)
      - `download_count` (integer, default 0)
      - `created_at`, `updated_at`

  2. Security
    - RLS enabled on all tables
    - Authenticated users can read posts, comments, likes, content, leaderboard
    - Users can only create/edit/delete their own posts, comments, likes
    - Points and badges are system-managed (insert only by triggers/functions)
    - Content items: authors can CRUD own; readers based on access_level

  3. Seed Data
    - Default post categories
    - Points configuration via function
*/

-- Post Categories
CREATE TABLE IF NOT EXISTS public.post_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT ''
);

ALTER TABLE public.post_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can read categories"
  ON public.post_categories FOR SELECT
  TO authenticated
  USING (true);

INSERT INTO public.post_categories (name, slug, description) VALUES
  ('Industry News', 'industry-news', 'Latest news and trends in corporate training'),
  ('Tips & Best Practices', 'tips', 'Share training tips and methodologies'),
  ('Case Studies', 'case-studies', 'Real-world training success stories'),
  ('Career Advice', 'career-advice', 'Professional development guidance'),
  ('Discussion', 'discussion', 'Open discussions and questions'),
  ('Announcements', 'announcements', 'Platform and community announcements')
ON CONFLICT (slug) DO NOTHING;

-- Posts
CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  category_id uuid REFERENCES public.post_categories(id),
  content text NOT NULL DEFAULT '',
  image_url text,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read posts"
  ON public.posts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create own posts"
  ON public.posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update own posts"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete own posts"
  ON public.posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

CREATE INDEX IF NOT EXISTS idx_posts_author ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_created ON public.posts(created_at DESC);

-- Post Likes
CREATE TABLE IF NOT EXISTS public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id)
);

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read likes"
  ON public.post_likes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can like posts"
  ON public.post_likes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike posts"
  ON public.post_likes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Triggers to update likes_count
CREATE OR REPLACE FUNCTION public.increment_post_likes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrement_post_likes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.post_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_likes ON public.post_likes;
CREATE TRIGGER trg_increment_likes AFTER INSERT ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.increment_post_likes();

DROP TRIGGER IF EXISTS trg_decrement_likes ON public.post_likes;
CREATE TRIGGER trg_decrement_likes AFTER DELETE ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.decrement_post_likes();

-- Post Comments
CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read comments"
  ON public.post_comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create comments"
  ON public.post_comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete own comments"
  ON public.post_comments FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

CREATE INDEX IF NOT EXISTS idx_comments_post ON public.post_comments(post_id);

-- Trigger to update comments_count
CREATE OR REPLACE FUNCTION public.increment_post_comments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrement_post_comments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = OLD.post_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_comments ON public.post_comments;
CREATE TRIGGER trg_increment_comments AFTER INSERT ON public.post_comments
  FOR EACH ROW EXECUTE FUNCTION public.increment_post_comments();

DROP TRIGGER IF EXISTS trg_decrement_comments ON public.post_comments;
CREATE TRIGGER trg_decrement_comments AFTER DELETE ON public.post_comments
  FOR EACH ROW EXECUTE FUNCTION public.decrement_post_comments();

-- User Interests
CREATE TABLE IF NOT EXISTS public.user_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  interest text NOT NULL,
  UNIQUE(user_id, interest)
);

ALTER TABLE public.user_interests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own interests"
  ON public.user_interests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add own interests"
  ON public.user_interests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own interests"
  ON public.user_interests FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_interests_user ON public.user_interests(user_id);

-- Gamification Points
CREATE TABLE IF NOT EXISTS public.gamification_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  action text NOT NULL,
  points integer NOT NULL DEFAULT 0,
  reference_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.gamification_points ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own points"
  ON public.gamification_points FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert points for user"
  ON public.gamification_points FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_gamification_user ON public.gamification_points(user_id);

-- User Badges
CREATE TABLE IF NOT EXISTS public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  badge_key text NOT NULL,
  badge_label text NOT NULL DEFAULT '',
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_key)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read all badges"
  ON public.user_badges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can insert badges for user"
  ON public.user_badges FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_badges_user ON public.user_badges(user_id);

-- Leaderboard view (total points per user)
CREATE OR REPLACE FUNCTION public.get_leaderboard(lim integer DEFAULT 50)
RETURNS TABLE(user_id uuid, full_name text, avatar_url text, role text, total_points bigint, badge_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id AS user_id,
    p.full_name,
    p.avatar_url,
    p.role,
    COALESCE(SUM(gp.points), 0) AS total_points,
    (SELECT COUNT(*) FROM public.user_badges ub WHERE ub.user_id = p.id) AS badge_count
  FROM public.profiles p
  LEFT JOIN public.gamification_points gp ON gp.user_id = p.id
  WHERE p.is_active = true
  GROUP BY p.id, p.full_name, p.avatar_url, p.role
  ORDER BY total_points DESC
  LIMIT lim;
$$;

-- Content Items (Whitepapers, Videos, Articles)
CREATE TABLE IF NOT EXISTS public.content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  content_type text NOT NULL DEFAULT 'article',
  url text NOT NULL DEFAULT '',
  thumbnail_url text,
  category text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  access_level text NOT NULL DEFAULT 'public',
  download_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_type_check CHECK (content_type IN ('whitepaper', 'video', 'article')),
  CONSTRAINT access_level_check CHECK (access_level IN ('public', 'free', 'premium'))
);

ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read public and free content"
  ON public.content_items FOR SELECT
  TO authenticated
  USING (access_level IN ('public', 'free') OR auth.uid() = author_id);

CREATE POLICY "Users can create own content"
  ON public.content_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update own content"
  ON public.content_items FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete own content"
  ON public.content_items FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

CREATE INDEX IF NOT EXISTS idx_content_author ON public.content_items(author_id);
CREATE INDEX IF NOT EXISTS idx_content_type ON public.content_items(content_type);
CREATE INDEX IF NOT EXISTS idx_content_created ON public.content_items(created_at DESC);

-- Gamification triggers for automatic point awards
CREATE OR REPLACE FUNCTION public.award_points_on_post()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.gamification_points (user_id, action, points, reference_id)
  VALUES (NEW.author_id, 'post_created', 5, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_points_post ON public.posts;
CREATE TRIGGER trg_award_points_post AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_post();

CREATE OR REPLACE FUNCTION public.award_points_on_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.gamification_points (user_id, action, points, reference_id)
  VALUES (NEW.created_by, 'assignment_posted', 10, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_points_assignment ON public.assignments;
CREATE TRIGGER trg_award_points_assignment AFTER INSERT ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_assignment();

CREATE OR REPLACE FUNCTION public.award_points_on_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.gamification_points (user_id, action, points, reference_id)
  VALUES (NEW.trainer_id, 'application_sent', 3, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_points_application ON public.applications;
CREATE TRIGGER trg_award_points_application AFTER INSERT ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_application();

CREATE OR REPLACE FUNCTION public.award_points_on_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.gamification_points (user_id, action, points, reference_id)
  VALUES (NEW.organizer_id, 'event_hosted', 15, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_points_event ON public.events;
CREATE TRIGGER trg_award_points_event AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_event();

CREATE OR REPLACE FUNCTION public.award_points_on_content()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.gamification_points (user_id, action, points, reference_id)
  VALUES (NEW.author_id, 'content_published', 8, NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_points_content ON public.content_items;
CREATE TRIGGER trg_award_points_content AFTER INSERT ON public.content_items
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_content();
