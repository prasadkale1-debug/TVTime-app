-- TVTime-app schema
-- Run this once in the Supabase SQL editor (Project > SQL Editor > New query).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, show_id)
);

create table if not exists public.watched_episodes (
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id text not null,
  episode_id text not null,
  watched_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);

create table if not exists public.ratings (
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id text not null,
  rating smallint not null check (rating between 1 and 10),
  updated_at timestamptz not null default now(),
  primary key (user_id, show_id)
);

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.watched_episodes enable row level security;
alter table public.ratings enable row level security;

drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users manage own follows" on public.follows;
create policy "Users manage own follows" on public.follows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own watched episodes" on public.watched_episodes;
create policy "Users manage own watched episodes" on public.watched_episodes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own ratings" on public.ratings;
create policy "Users manage own ratings" on public.ratings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
