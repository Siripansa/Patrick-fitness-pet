-- Run this once in the Supabase SQL Editor for your project.

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.subscribers enable row level security;

-- Anyone (including anonymous Supabase Auth users) can sign themselves up.
-- No select/update/delete policies are created, so the table stays write-only
-- from the client — subscribers can't read or tamper with the list.
create policy "Anyone can insert their own subscription"
  on public.subscribers for insert
  to anon, authenticated
  with check (true);
