-- Run this once in the Supabase SQL Editor for your project.

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  goal text not null default 'fatLoss',
  frequency smallint not null default 3,
  checked jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

create policy "Users can read their own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.user_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
