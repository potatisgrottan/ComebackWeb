-- COMEBACK: Stage 2 Supabase schema with strict Row-Level Security (RLS)
-- Run this SQL in your Supabase project's SQL Editor.

create table if not exists public.comeback_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  payload jsonb not null,
  device_id text,
  client_updated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.comeback_state enable row level security;

-- Drop old policies if re-running this migration
drop policy if exists "Users can read own comeback_state" on public.comeback_state;
drop policy if exists "Users can insert own comeback_state" on public.comeback_state;
drop policy if exists "Users can update own comeback_state" on public.comeback_state;
drop policy if exists "Users can delete own comeback_state" on public.comeback_state;

-- Strict single-owner RLS: only the signed-in user can read/write their row
create policy "Users can read own comeback_state"
  on public.comeback_state
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own comeback_state"
  on public.comeback_state
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own comeback_state"
  on public.comeback_state
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own comeback_state"
  on public.comeback_state
  for delete
  using (auth.uid() = user_id);

-- Automatically update updated_at on every write
create or replace function public.handle_comeback_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_comeback_state_updated_at on public.comeback_state;
create trigger trg_comeback_state_updated_at
  before update on public.comeback_state
  for each row
  execute function public.handle_comeback_state_updated_at();
