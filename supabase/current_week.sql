-- Run this once in the Supabase SQL Editor for your project.
-- Tracks which training week the user is currently on.

alter table public.user_progress
  add column if not exists current_week integer not null default 1;
