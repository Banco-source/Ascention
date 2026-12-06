-- Ascension 2.0 — Supabase schema
-- Le schéma est déjà déployé sur le projet lié au dépôt.
-- Ne jamais mettre une clé service_role dans l'application.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'Athlète' check (char_length(username) between 1 and 20),
  rank_label text not null default 'Non classé' check (char_length(rank_label) <= 30),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists rank_label text not null default 'Non classé' check (char_length(rank_label) <= 30);

create table if not exists public.friend_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 32),
  invite_code text not null unique check (invite_code ~ '^[A-Z0-9]{6,12}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id uuid not null references public.friend_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table if not exists public.weekly_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  score integer not null default 0 check (score between 0 and 3),
  rank_label text not null default 'Non classé' check (char_length(rank_label) <= 30),
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start)
);

create index if not exists group_members_user_id_idx on public.group_members(user_id);
create index if not exists group_members_group_id_idx on public.group_members(group_id);
create index if not exists weekly_scores_week_start_idx on public.weekly_scores(week_start);

create schema if not exists ascension_private;
revoke all on schema ascension_private from public, anon, authenticated;
grant usage on schema ascension_private to authenticated;

create or replace function ascension_private.is_group_member(p_group_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $fn$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.user_id = (select auth.uid())
  );
$fn$;

create or replace function ascension_private.shares_group(p_other_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $fn$
  select exists (
    select 1 from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_other_user_id
  );
$fn$;

revoke all on function ascension_private.is_group_member(uuid) from public, anon;
revoke all on function ascension_private.shares_group(uuid) from public, anon;
grant execute on function ascension_private.is_group_member(uuid) to authenticated;
grant execute on function ascension_private.shares_group(uuid) to authenticated;

create or replace function public.add_group_owner_as_member()
returns trigger language plpgsql security definer set search_path = ''
as $fn$
begin
  insert into public.group_members(group_id, user_id)
  values (new.id, new.owner_id)
  on conflict do nothing;
  return new;
end;
$fn$;

drop trigger if exists add_group_owner_after_insert on public.friend_groups;
create trigger add_group_owner_after_insert
after insert on public.friend_groups
for each row execute function public.add_group_owner_as_member();

create or replace function ascension_private.join_group_by_code(p_invite_code text)
returns uuid language plpgsql security definer set search_path = ''
as $fn$
declare
  v_group_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Connexion requise'; end if;
  select fg.id into v_group_id
  from public.friend_groups fg
  where fg.invite_code = upper(trim(p_invite_code));
  if v_group_id is null then raise exception 'Code de groupe introuvable'; end if;
  insert into public.group_members(group_id, user_id)
  values (v_group_id, (select auth.uid()))
  on conflict do nothing;
  return v_group_id;
end;
$fn$;

revoke all on function ascension_private.join_group_by_code(text) from public, anon;
grant execute on function ascension_private.join_group_by_code(text) to authenticated;

create or replace function public.join_friend_group(p_invite_code text)
returns uuid language sql security invoker set search_path = ''
as $fn$
  select ascension_private.join_group_by_code(p_invite_code);
$fn$;

-- Création d'un groupe : l'identité vient du JWT courant, jamais d'un UUID envoyé par l'application.
-- SECURITY INVOKER conserve la politique RLS friend_groups_insert_owner.
create or replace function public.create_friend_group(p_name text, p_invite_code text)
returns public.friend_groups
language plpgsql
security invoker
set search_path = ''
as $fn$
declare
  v_group public.friend_groups;
begin
  if (select auth.uid()) is null then
    raise exception 'Connexion requise';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 2 and 32 then
    raise exception 'Le nom du groupe doit contenir entre 2 et 32 caractères';
  end if;
  if p_invite_code is null or upper(trim(p_invite_code)) !~ '^[A-Z0-9]{6,12}
revoke all on function public.add_group_owner_as_member() from public, anon, authenticated;
revoke all on function public.join_friend_group(text) from public, anon;
grant execute on function public.join_friend_group(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.friend_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.weekly_scores enable row level security;

revoke all on table public.profiles, public.friend_groups, public.group_members, public.weekly_scores from anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert on table public.friend_groups to authenticated;
grant select, delete on table public.group_members to authenticated;
grant select, insert, update on table public.weekly_scores to authenticated;

drop policy if exists profiles_select_self_or_group on public.profiles;
create policy profiles_select_self_or_group on public.profiles
for select to authenticated
using (id = (select auth.uid()) or ascension_private.shares_group(id));
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists friend_groups_select_members on public.friend_groups;
create policy friend_groups_select_members on public.friend_groups
for select to authenticated using (ascension_private.is_group_member(id));
drop policy if exists friend_groups_insert_owner on public.friend_groups;
create policy friend_groups_insert_owner on public.friend_groups
for insert to authenticated with check (owner_id = (select auth.uid()));

drop policy if exists group_members_select_group on public.group_members;
create policy group_members_select_group on public.group_members
for select to authenticated
using (user_id = (select auth.uid()) or ascension_private.is_group_member(group_id));
drop policy if exists group_members_delete_self on public.group_members;
create policy group_members_delete_self on public.group_members
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists weekly_scores_select_group on public.weekly_scores;
create policy weekly_scores_select_group on public.weekly_scores
for select to authenticated
using (user_id = (select auth.uid()) or ascension_private.shares_group(user_id));
drop policy if exists weekly_scores_insert_self on public.weekly_scores;
create policy weekly_scores_insert_self on public.weekly_scores
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists weekly_scores_update_self on public.weekly_scores;
create policy weekly_scores_update_self on public.weekly_scores
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
 then
    raise exception 'Code d’invitation invalide';
  end if;

  insert into public.friend_groups(name, invite_code, owner_id)
  values (trim(p_name), upper(trim(p_invite_code)), (select auth.uid()))
  returning * into v_group;

  return v_group;
end;
$fn$;

revoke all on function public.create_friend_group(text, text) from public, anon;
grant execute on function public.create_friend_group(text, text) to authenticated;

revoke all on function public.add_group_owner_as_member() from public, anon, authenticated;
revoke all on function public.join_friend_group(text) from public, anon;
grant execute on function public.join_friend_group(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.friend_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.weekly_scores enable row level security;

revoke all on table public.profiles, public.friend_groups, public.group_members, public.weekly_scores from anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert on table public.friend_groups to authenticated;
grant select, delete on table public.group_members to authenticated;
grant select, insert, update on table public.weekly_scores to authenticated;

drop policy if exists profiles_select_self_or_group on public.profiles;
create policy profiles_select_self_or_group on public.profiles
for select to authenticated
using (id = (select auth.uid()) or ascension_private.shares_group(id));
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists friend_groups_select_members on public.friend_groups;
create policy friend_groups_select_members on public.friend_groups
for select to authenticated using (ascension_private.is_group_member(id));
drop policy if exists friend_groups_insert_owner on public.friend_groups;
create policy friend_groups_insert_owner on public.friend_groups
for insert to authenticated with check (owner_id = (select auth.uid()));

drop policy if exists group_members_select_group on public.group_members;
create policy group_members_select_group on public.group_members
for select to authenticated
using (user_id = (select auth.uid()) or ascension_private.is_group_member(group_id));
drop policy if exists group_members_delete_self on public.group_members;
create policy group_members_delete_self on public.group_members
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists weekly_scores_select_group on public.weekly_scores;
create policy weekly_scores_select_group on public.weekly_scores
for select to authenticated
using (user_id = (select auth.uid()) or ascension_private.shares_group(user_id));
drop policy if exists weekly_scores_insert_self on public.weekly_scores;
create policy weekly_scores_insert_self on public.weekly_scores
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists weekly_scores_update_self on public.weekly_scores;
create policy weekly_scores_update_self on public.weekly_scores
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
