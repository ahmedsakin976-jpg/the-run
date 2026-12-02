# Supabase portfolio schema reference

This is a readable reference for the SQL already applied through the Supabase integration. It is not a manually-run migration file. Admin write policies assume a trusted Auth JWT email claim; RLS restricts writes to `mdshahariyar8@gmail.com`.

```sql
CREATE TABLE public.profile (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  name text NOT NULL DEFAULT 'Md. Shahriyar Ahmed',
  roles text[] NOT NULL DEFAULT ARRAY['Researcher','Engineer','Teacher'],
  bio text NOT NULL DEFAULT '[PLACEHOLDER]',
  email text NOT NULL DEFAULT 'mdshahariyar8@gmail.com',
  github_url text NOT NULL DEFAULT 'https://github.com/ahmed-shahriyar',
  linkedin_url text NOT NULL DEFAULT 'https://www.linkedin.com/in/ahmed-shahriyar-655831174/',
  codeforces_handle text NOT NULL DEFAULT 'ahmed_shahriyar',
  photo_url text,
  resume_url text
);
CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
  level integer CHECK (level BETWEEN 1 AND 5), exploring boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL,
  description text NOT NULL DEFAULT '[PLACEHOLDER]', stack text[] NOT NULL DEFAULT '{}',
  github_url text, demo_url text, status text NOT NULL DEFAULT '[PLACEHOLDER]',
  image_url text, sort_order integer NOT NULL DEFAULT 0, visible boolean NOT NULL DEFAULT true
);
CREATE TABLE public.research (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  title text NOT NULL DEFAULT 'Pediatric chest X-ray pneumonia classification with ResNet-18: Standard CE vs Class-Weighted CE',
  status_label text NOT NULL DEFAULT 'Manuscript in preparation', dataset text NOT NULL DEFAULT '[PLACEHOLDER]',
  tools text[] NOT NULL DEFAULT '{}',
  takeaway text NOT NULL DEFAULT 'Weighted loss raised specificity from 44.87% to 58.55% while keeping sensitivity above 99%.'
);
CREATE TABLE public.research_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), label text NOT NULL,
  standard_value numeric NOT NULL, weighted_value numeric NOT NULL, sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.cp_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id), current_rating integer, ghost_rating integer,
  goal_rating integer NOT NULL DEFAULT 1200, total_solved integer, use_live_data boolean NOT NULL DEFAULT true
);
CREATE TABLE public.cp_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), topic text NOT NULL,
  solved_count integer, best_problem text, sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.think_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), problem_name text NOT NULL DEFAULT '[PLACEHOLDER]',
  topic text NOT NULL DEFAULT '[PLACEHOLDER]', approach text NOT NULL DEFAULT '[PLACEHOLDER]',
  insight text NOT NULL DEFAULT '[PLACEHOLDER]', complexity text NOT NULL DEFAULT '[PLACEHOLDER]',
  bug_fixed text NOT NULL DEFAULT '[PLACEHOLDER]', sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.heatmap_days (
  day date PRIMARY KEY, solved boolean NOT NULL DEFAULT false, note text
);
CREATE TABLE public.teaching (
  id boolean PRIMARY KEY DEFAULT true CHECK (id), description text NOT NULL DEFAULT 'HSC ICT coaching in Netrokona',
  tagline_1 text NOT NULL DEFAULT 'Concept বোঝো, Marks আসবেই.',
  tagline_2 text NOT NULL DEFAULT 'শিখো বুঝে, মুখস্থ নয়.',
  link text NOT NULL DEFAULT 'https://binaryacademy.lovable.app/'
);
CREATE TABLE public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  section_order text[] NOT NULL DEFAULT ARRAY['Start','Learn','Build','Research','Compete','Teach','Finish'],
  hidden_sections text[] NOT NULL DEFAULT '{}', default_theme text NOT NULL DEFAULT 'dark',
  accent_color text NOT NULL DEFAULT '#19D5F2', next_stop text NOT NULL DEFAULT 'higher studies abroad',
  site_label text NOT NULL DEFAULT 'A PERSONAL RUN / 2025'
);
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL,
  body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), read boolean NOT NULL DEFAULT false
);

-- Enable RLS on every table.
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cp_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.think_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.heatmap_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teaching ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Public portfolio content: public SELECT; write access only to the approved administrator email claim.
CREATE POLICY profile_public_read ON public.profile FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY profile_admin_write ON public.profile FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY skills_public_read ON public.skills FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY skills_admin_write ON public.skills FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY projects_public_read ON public.projects FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY projects_admin_write ON public.projects FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY research_public_read ON public.research FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY research_admin_write ON public.research FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY research_metrics_public_read ON public.research_metrics FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY research_metrics_admin_write ON public.research_metrics FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY cp_settings_public_read ON public.cp_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY cp_settings_admin_write ON public.cp_settings FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY cp_topics_public_read ON public.cp_topics FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY cp_topics_admin_write ON public.cp_topics FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY think_cards_public_read ON public.think_cards FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY think_cards_admin_write ON public.think_cards FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY heatmap_days_public_read ON public.heatmap_days FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY heatmap_days_admin_write ON public.heatmap_days FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY teaching_public_read ON public.teaching FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY teaching_admin_write ON public.teaching FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY site_settings_public_read ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY site_settings_admin_write ON public.site_settings FOR ALL TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');

-- Public message creation; only an authenticated admin can read, update, or delete messages.
CREATE POLICY messages_public_insert ON public.messages FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY messages_admin_read ON public.messages FOR SELECT TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY messages_admin_update ON public.messages FOR UPDATE TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com') WITH CHECK ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');
CREATE POLICY messages_admin_delete ON public.messages FOR DELETE TO authenticated USING ((auth.jwt() ->> 'email') = 'mdshahariyar8@gmail.com');

-- Least-privilege Data API grants. RLS policies still determine which rows authenticated users can change.
GRANT SELECT ON public.profile, public.skills, public.projects, public.research, public.research_metrics,
  public.cp_settings, public.cp_topics, public.think_cards, public.heatmap_days, public.teaching, public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile, public.skills, public.projects, public.research,
  public.research_metrics, public.cp_settings, public.cp_topics, public.think_cards, public.heatmap_days,
  public.teaching, public.site_settings TO authenticated;
GRANT INSERT ON public.messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.messages TO authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON ALL TABLES IN SCHEMA public FROM authenticated;
GRANT ALL PRIVILEGES ON public.profile, public.skills, public.projects, public.research, public.research_metrics,
  public.cp_settings, public.cp_topics, public.think_cards, public.heatmap_days, public.teaching,
  public.site_settings, public.messages TO service_role;
```

## Policy summary

- `*_public_read`: anyone (`anon` and `authenticated`) may read the public portfolio rows.
- `*_admin_write`: only authenticated requests with `auth.jwt() ->> 'email' = 'mdshahariyar8@gmail.com'` may write portfolio content.
- `messages_public_insert`: visitors may submit a message; no read access is granted to `anon`.
- `messages_admin_read`: only the authenticated user whose JWT email is `mdshahariyar8@gmail.com` may view messages.
- `messages_admin_update`: only the authenticated user whose JWT email is `mdshahariyar8@gmail.com` may read/update rows being changed and the resulting row must still belong to an admin-authorized operation.
- `messages_admin_delete`: only the authenticated user whose JWT email is `mdshahariyar8@gmail.com` may delete messages.
- SQL grants determine which API operations a role can attempt; RLS policies above remain the row-level gate.

The browser client uses only the Supabase publishable/anon key. No service-role key is present in client code.

The database also has two additive site-settings columns used by the content layer: `next_stop` and `site_label`, plus nullable `skills.level` so an unset level remains an honest `[LEVEL]` placeholder.

```sql
ALTER TABLE public.site_settings ADD COLUMN next_stop text NOT NULL DEFAULT 'higher studies abroad';
ALTER TABLE public.site_settings ADD COLUMN site_label text NOT NULL DEFAULT 'A PERSONAL RUN / 2025';
ALTER TABLE public.skills ALTER COLUMN level DROP NOT NULL, ALTER COLUMN level DROP DEFAULT;
```
```