-- ConnectHub multi-university data model.
-- Every academic record carries university_id. Composite foreign keys prevent
-- references across university boundaries. Hasura permissions must be applied
-- before exposing these tables through GraphQL (see NHOST_SETUP.md).

CREATE TABLE IF NOT EXISTS public.universities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  country_code char(2),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.university_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('student','lecturer','university_admin','super_admin')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  registration_number text,
  staff_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (university_id, user_id),
  UNIQUE (id, university_id)
);
CREATE INDEX IF NOT EXISTS university_memberships_user_idx
  ON public.university_memberships(user_id, status);
CREATE INDEX IF NOT EXISTS university_memberships_university_idx
  ON public.university_memberships(university_id, status);

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','archived')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, university_id),
  UNIQUE (university_id, code)
);
CREATE INDEX IF NOT EXISTS courses_university_status_idx
  ON public.courses(university_id, status);

CREATE TABLE IF NOT EXISTS public.learning_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  course_id uuid,
  title text NOT NULL,
  description text,
  file_id text NOT NULL,
  file_name text,
  mime_type text,
  published boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id, university_id)
    REFERENCES public.courses(id, university_id) ON DELETE SET NULL (course_id),
  UNIQUE (id, university_id)
);
CREATE INDEX IF NOT EXISTS learning_materials_visible_idx
  ON public.learning_materials(university_id, published, created_at DESC);

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  published boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, university_id)
);
CREATE INDEX IF NOT EXISTS announcements_visible_idx
  ON public.announcements(university_id, published, created_at DESC);

CREATE TABLE IF NOT EXISTS public.discussions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  course_id uuid,
  title text NOT NULL,
  body text NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','locked','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id, university_id)
    REFERENCES public.courses(id, university_id) ON DELETE SET NULL (course_id),
  UNIQUE (id, university_id)
);
CREATE INDEX IF NOT EXISTS discussions_university_created_idx
  ON public.discussions(university_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.discussion_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  discussion_id uuid NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (discussion_id, university_id)
    REFERENCES public.discussions(id, university_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS discussion_posts_discussion_idx
  ON public.discussion_posts(university_id, discussion_id, created_at);

CREATE TABLE IF NOT EXISTS public.timetable_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  course_id uuid,
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  location text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  FOREIGN KEY (course_id, university_id)
    REFERENCES public.courses(id, university_id) ON DELETE SET NULL (course_id),
  UNIQUE (id, university_id)
);
CREATE INDEX IF NOT EXISTS timetable_events_university_start_idx
  ON public.timetable_events(university_id, starts_at);

CREATE OR REPLACE FUNCTION public.connecthub_set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'universities','university_memberships','courses','learning_materials',
    'announcements','discussions','timetable_events'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.connecthub_set_updated_at()',
      t
    );
  END LOOP;
END;
$$;
