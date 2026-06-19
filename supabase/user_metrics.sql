-- Run this once in the Supabase SQL Editor for your project.
-- Adds personal metrics used to estimate starting lift weights.

alter table public.user_progress
  add column if not exists gender text,
  add column if not exists weight_kg numeric,
  add column if not exists height_cm numeric;
