-- CareerOS Relational Schema for Supabase (PostgreSQL + RLS)
-- Run this in your Supabase SQL Editor to enable live persistence.

create extension if not exists "pgcrypto";

-- 1. Student Profiles & Career DNA
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Vijay Kumar Yathnur',
  email text,
  current_stage text not null default 'Final Year B.Tech · CS',
  target_role_id text not null default 'ai-systems-engineer',
  weekly_hours_target integer not null default 14,
  career_statement text not null default 'Architecting deterministic, low-latency AI products with strong systems fundamentals.',
  theme_preference text not null default 'light' check (theme_preference in ('light', 'dark')),
  onboarding_completed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Skill Mastery & Gap Tracking
create table if not exists public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id text not null,
  skill_name text not null,
  domain text not null,
  current_level integer not null check (current_level between 0 and 100),
  target_level integer not null check (target_level between 0 and 100),
  weekly_delta integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(user_id, skill_id)
);

-- 3. Learning Roadmap Milestones
create table if not exists public.roadmap_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  milestone_key text not null,
  phase_number integer not null,
  title text not null,
  skill_domain text not null,
  estimated_hours integer not null default 6,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  due_label text,
  completed_at timestamptz,
  unique(user_id, milestone_key)
);

-- 4. Weekly Learning Activity Log
create table if not exists public.weekly_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_code text not null,
  hours_logged numeric(4,1) not null default 0,
  sessions_count integer not null default 0,
  logged_date date not null default current_date,
  unique(user_id, logged_date)
);

-- 5. Saved Opportunities
create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  opportunity_id text not null,
  status text not null default 'saved' check (status in ('saved', 'applied', 'interviewing')),
  created_at timestamptz not null default now(),
  unique(user_id, opportunity_id)
);

-- 6. AI Advisor Thread History
create table if not exists public.advisor_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context_tag text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.user_skills enable row level security;
alter table public.roadmap_milestones enable row level security;
alter table public.weekly_activity enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.advisor_messages enable row level security;

-- Policies: users can only read and modify their own rows
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own skills" on public.user_skills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own milestones" on public.roadmap_milestones
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own activity" on public.weekly_activity
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own saved opportunities" on public.saved_opportunities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own advisor messages" on public.advisor_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
