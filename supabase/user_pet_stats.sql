-- Run this once in the Supabase SQL Editor for your project.
--
-- Note: aura_color stores the same ids used in the app's AURAS list
-- ("green" | "pink" | "blue"), not the display labels, so the default
-- below is "green" rather than "neon-green".

create table if not exists public.user_pet_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pet_type text not null default 'cat',
  aura_color text not null default 'green',
  total_xp integer not null default 0,
  current_level integer not null default 1,
  streak_days integer not null default 0,
  last_completed_date date,
  created_at timestamptz not null default now()
);

alter table public.user_pet_stats enable row level security;

create policy "Users can read their own pet stats"
  on public.user_pet_stats for select
  using (auth.uid() = user_id);

create policy "Users can insert their own pet stats"
  on public.user_pet_stats for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own pet stats"
  on public.user_pet_stats for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
