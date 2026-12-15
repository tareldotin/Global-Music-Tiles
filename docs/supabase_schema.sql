-- Global Music Tiles — Phase 5 Supabase Schema Reference
-- Run this in your Supabase SQL Editor when ready to enable cloud accounts & live leaderboards.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (char_length(username) between 2 and 24),
  country_code text not null default 'GL',
  xp integer not null default 0,
  level integer not null default 1,
  total_plays integer not null default 0,
  total_perfects integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  song_id text not null,
  difficulty text not null check (difficulty in ('easy', 'normal', 'hard', 'expert')),
  score integer not null check (score >= 0),
  accuracy numeric(5, 2) not null check (accuracy between 0 and 100),
  grade text not null check (grade in ('S+', 'S', 'A', 'B', 'C', 'D')),
  max_combo integer not null check (max_combo >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, song_id, difficulty)
);

alter table public.profiles enable row level security;
alter table public.scores enable row level security;

create policy "Profiles are readable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Scores are readable by everyone"
  on public.scores for select using (true);

create policy "Authenticated users submit scores via verified Edge Function or self policy"
  on public.scores for insert with check (auth.uid() = user_id);
