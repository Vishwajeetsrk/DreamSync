-- =========================================================================
-- DreamSync Production Schema Migration (PostgreSQL / Supabase)
-- Adapted to existing public.profiles table (PK: uid, display_name, photo_url)
-- Safe to re-run (idempotent). Enforces Row-Level Security (RLS).
-- =========================================================================

-- 1. Ensure public.profiles exists (skipped if already present)
create table if not exists public.profiles (
  uid text primary key,
  email text unique,
  display_name text,
  photo_url text,
  role text not null default 'user',
  language text not null default 'en',
  timezone text default 'Asia/Kolkata',
  consent_analytics boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely add any missing columns to existing public.profiles table
alter table public.profiles
  add column if not exists role text not null default 'user',
  add column if not exists language text not null default 'en',
  add column if not exists timezone text default 'Asia/Kolkata',
  add column if not exists consent_analytics boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- Add role / language CHECK constraints only if missing
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check
      check (role in ('user', 'creator', 'admin', 'super_admin'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_language_check'
  ) then
    alter table public.profiles
      add constraint profiles_language_check
      check (language in ('en', 'hi'));
  end if;
end $$;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid()::text = uid);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid()::text = uid)
  with check (auth.uid()::text = uid);

-- Prevent authenticated/anon users from self-escalating their role
revoke update (role) on public.profiles from authenticated, anon;

-- 2. Immutable Admin Audit Logs (server service_role only)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text not null,
  actor_email text,
  action text not null,
  entity text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_actor on public.admin_audit_logs (actor_id);

alter table public.admin_audit_logs enable row level security;
-- No anon/authenticated policies: service_role accesses exclusively after DB role check.

-- 3. AI Credit Accounts & Atomic Reservation Ledger (references profiles.uid)
create table if not exists public.ai_credit_accounts (
  user_id text primary key references public.profiles(uid) on delete cascade,
  balance integer not null default 100 check (balance >= 0),
  monthly_quota integer not null default 100 check (monthly_quota >= 0),
  used_this_month integer not null default 0 check (used_this_month >= 0),
  updated_at timestamptz not null default now()
);

alter table public.ai_credit_accounts enable row level security;

drop policy if exists "credit_accounts_select_own" on public.ai_credit_accounts;
create policy "credit_accounts_select_own"
  on public.ai_credit_accounts for select
  using (auth.uid()::text = user_id);

create table if not exists public.ai_credit_reservations (
  idempotency_key text primary key,
  user_id text not null references public.profiles(uid) on delete cascade,
  cost integer not null check (cost > 0),
  tool text not null,
  status text not null check (status in ('reserved', 'settled', 'released')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_credit_reservations_user on public.ai_credit_reservations (user_id, created_at desc);

alter table public.ai_credit_reservations enable row level security;

drop policy if exists "credit_reservations_select_own" on public.ai_credit_reservations;
create policy "credit_reservations_select_own"
  on public.ai_credit_reservations for select
  using (auth.uid()::text = user_id);

-- 4. Modular AI Skills Overrides
create table if not exists public.ai_skills (
  id text primary key,
  name text not null,
  category text not null,
  description text not null,
  persona text not null,
  system_prompt text not null,
  credit_cost integer not null default 2 check (credit_cost > 0),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.ai_skills enable row level security;

drop policy if exists "ai_skills_public_read" on public.ai_skills;
create policy "ai_skills_public_read"
  on public.ai_skills for select
  using (true);

-- 5. Feedback & Bug Report Queue
create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id text,
  category text not null default 'bug' check (category in ('bug', 'feature', 'feedback', 'support')),
  title text not null,
  message text not null,
  screenshot_url text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'published')),
  created_at timestamptz not null default now()
);

alter table public.feedback_reports enable row level security;

drop policy if exists "feedback_insert_any_auth" on public.feedback_reports;
create policy "feedback_insert_any_auth"
  on public.feedback_reports for insert
  with check (auth.uid() is not null);


-- 6. Admin Blog Studio Posts (public read for published only; writes via service_role)
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  content_html text not null default '',
  cover_image text not null default '',
  video_url text not null default '',
  author_name text not null default 'DreamSync Team',
  tags text[] not null default '{}',
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  read_minutes integer not null default 1 check (read_minutes >= 1),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_status_updated on public.blog_posts (status, updated_at desc);

alter table public.blog_posts enable row level security;

drop policy if exists "blog_posts_public_read_published" on public.blog_posts;
create policy "blog_posts_public_read_published"
  on public.blog_posts for select
  using (status = 'published');
