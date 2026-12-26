-- Kodex: databáze pro webovou verzi s přihlášením.
-- Každý hráč vidí jen svoje postavy a poznámky, DM vidí postavy všech.
-- Obsah z knih dostane jen hráč, kterého DM schválil; bytosti z bestiáře
-- jen ty, které DM jeho postavě odemkl (porazila je).

create table if not exists public.dm (user_id uuid primary key references auth.users on delete cascade);

create or replace function public.is_dm() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.dm where user_id = auth.uid()) $$;

create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  nick text not null default '' check (char_length(nick) <= 60),
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_approved() returns boolean
  language sql stable security definer set search_path = public
  as $$ select public.is_dm() or exists (select 1 from public.profiles where id = auth.uid() and approved) $$;

create table if not exists public.characters (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 80),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.notes (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) <= 80),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);

create table if not exists public.campaigns (
  id text primary key check (char_length(id) <= 80),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_world (
  campaign_id text not null references public.campaigns on delete cascade,
  id text not null check (char_length(id) <= 80),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (campaign_id, id)
);

create table if not exists public.content (key text primary key, data jsonb not null);

create table if not exists public.creatures (id text primary key, data jsonb not null);

create table if not exists public.unlocks (
  owner uuid not null references auth.users on delete cascade,
  character_id text not null,
  creature_id text not null references public.creatures on delete cascade,
  campaign_id text,
  created_at timestamptz not null default now(),
  primary key (owner, character_id, creature_id)
);

alter table public.dm enable row level security;
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.notes enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_world enable row level security;
alter table public.content enable row level security;
alter table public.creatures enable row level security;
alter table public.unlocks enable row level security;

-- dm: tabulku nikdo z aplikace nečte ani nemění (jen funkce is_dm)

drop policy if exists "profil: vlastní a DM" on public.profiles;
create policy "profil: vlastní a DM" on public.profiles for select to authenticated using (id = auth.uid() or public.is_dm());
drop policy if exists "profil: založit vlastní" on public.profiles;
create policy "profil: založit vlastní" on public.profiles for insert to authenticated with check (id = auth.uid() and approved = true);
drop policy if exists "profil: upravit vlastní nebo DM" on public.profiles;
create policy "profil: upravit vlastní nebo DM" on public.profiles for update to authenticated using (id = auth.uid() or public.is_dm()) with check (id = auth.uid() or public.is_dm());
drop policy if exists "profil: DM maže" on public.profiles;
create policy "profil: DM maže" on public.profiles for delete to authenticated using (public.is_dm());
-- hráč si sám schválení nastavit nemůže
revoke update on public.profiles from authenticated;
grant update (nick) on public.profiles to authenticated;
create or replace function public.set_approved(player uuid, value boolean) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dm() then raise exception 'jen DM'; end if;
  update public.profiles set approved = value where id = player;
end $$;

drop policy if exists "postavy: vlastník" on public.characters;
create policy "postavy: vlastník" on public.characters for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "postavy: DM čte" on public.characters;
create policy "postavy: DM čte" on public.characters for select to authenticated using (public.is_dm());

drop policy if exists "poznámky: vlastník" on public.notes;
create policy "poznámky: vlastník" on public.notes for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "kampaně: DM" on public.campaigns;
create policy "kampaně: DM" on public.campaigns for all to authenticated using (public.is_dm()) with check (public.is_dm());
drop policy if exists "svět: DM" on public.campaign_world;
create policy "svět: DM" on public.campaign_world for all to authenticated using (public.is_dm()) with check (public.is_dm());

drop policy if exists "obsah: schválení" on public.content;
create policy "obsah: schválení" on public.content for select to authenticated using (public.is_approved());

drop policy if exists "bytosti: DM nebo odemčené" on public.creatures;
create policy "bytosti: DM nebo odemčené" on public.creatures for select to authenticated
  using (public.is_dm() or (public.is_approved() and exists (select 1 from public.unlocks u where u.owner = auth.uid() and u.creature_id = creatures.id)));

drop policy if exists "odemčení: hráč čte svoje" on public.unlocks;
create policy "odemčení: hráč čte svoje" on public.unlocks for select to authenticated using (owner = auth.uid() or public.is_dm());
drop policy if exists "odemčení: DM" on public.unlocks;
create policy "odemčení: DM" on public.unlocks for all to authenticated using (public.is_dm()) with check (public.is_dm());

-- anonymní návštěvník nevidí nic
revoke all on all tables in schema public from anon;
grant update (id, nick) on public.profiles to authenticated;

-- přihlášení smí s tabulkami pracovat, co konkrétně, hlídají pravidla výše
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.characters, public.notes, public.campaigns, public.campaign_world, public.unlocks to authenticated;
grant select on public.content, public.creatures to authenticated;
revoke update on public.profiles from authenticated;
grant update (id, nick) on public.profiles to authenticated;
grant execute on function public.is_dm(), public.is_approved(), public.set_approved(uuid, boolean) to authenticated;

-- Hráči nemusí čekat na schválení: přístup mají hned, DM může jen zablokovat.
alter table public.profiles alter column approved set default true;
drop policy if exists "profil: založit vlastní" on public.profiles;
create policy "profil: založit vlastní" on public.profiles for insert to authenticated with check (id = auth.uid() and approved = true);

-- zkušenosti postav: přiděluje jen DM, hráč je čte
create table if not exists public.xp (
  owner uuid not null references auth.users on delete cascade,
  character_id text not null,
  total integer not null default 0 check (total >= 0),
  log jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, character_id)
);
alter table public.xp enable row level security;
drop policy if exists "zkušenosti: hráč čte svoje" on public.xp;
create policy "zkušenosti: hráč čte svoje" on public.xp for select to authenticated using (owner = auth.uid() or public.is_dm());
drop policy if exists "zkušenosti: DM" on public.xp;
create policy "zkušenosti: DM" on public.xp for all to authenticated using (public.is_dm()) with check (public.is_dm());
grant select, insert, update, delete on public.xp to authenticated;

-- hráč smí znát jen NÁZEV kampaně, ve které hraje některá jeho postava; nic dalšího z kampaně
create or replace function public.moje_kampane() returns table (name text)
  language sql stable security definer set search_path = public as $$
  select c.data->>'name' from public.campaigns c
  where exists (select 1 from jsonb_array_elements(coalesce(c.data->'members', '[]'::jsonb)) m where m->>'uid' = auth.uid()::text)
  order by c.data->>'name';
$$;
revoke all on function public.moje_kampane() from public, anon;
grant execute on function public.moje_kampane() to authenticated;
