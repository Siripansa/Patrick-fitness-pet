-- Run this once in the Supabase SQL Editor for your project.
-- Adds a permanent, never-reset "Total Pet Power" score, separate from
-- total_xp/current_level (leveling) and streak_days (calendar streak).

alter table public.user_pet_stats
  add column if not exists total_str integer not null default 0;
