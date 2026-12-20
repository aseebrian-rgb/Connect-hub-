DROP TRIGGER IF EXISTS set_updated_at ON public.timetable_events;
DROP TRIGGER IF EXISTS set_updated_at ON public.discussions;
DROP TRIGGER IF EXISTS set_updated_at ON public.announcements;
DROP TRIGGER IF EXISTS set_updated_at ON public.learning_materials;
DROP TRIGGER IF EXISTS set_updated_at ON public.courses;
DROP TRIGGER IF EXISTS set_updated_at ON public.university_memberships;
DROP TRIGGER IF EXISTS set_updated_at ON public.universities;

DROP TABLE IF EXISTS public.discussion_posts;
DROP TABLE IF EXISTS public.discussions;
DROP TABLE IF EXISTS public.timetable_events;
DROP TABLE IF EXISTS public.announcements;
DROP TABLE IF EXISTS public.learning_materials;
DROP TABLE IF EXISTS public.courses;
DROP TABLE IF EXISTS public.university_memberships;
DROP TABLE IF EXISTS public.universities;
DROP FUNCTION IF EXISTS public.connecthub_set_updated_at();
