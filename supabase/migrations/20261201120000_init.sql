-- Bilsem Faz 1 şeması: veli hesabı (auth.users) → çocuk profilleri → beceri özeti + cevap günlüğü.
-- Çocuk verisi gizli: her tabloda yalnızca çocuğun velisi okur/yazar (RLS).

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30), -- yalnızca takma ad (KVKK: en az veri)
  grade smallint not null check (grade between 1 and 3),
  created_at timestamptz not null default now()
);
create index children_parent_idx on public.children (parent_id);

create table public.skill_stats (
  child_id uuid not null references public.children (id) on delete cascade,
  skill text not null check (skill in ('pattern', 'matrix', 'number', 'memory')),
  ability real not null check (ability between 0.5 and 5.5),
  attempts integer not null check (attempts >= 0),
  correct integer not null check (correct between 0 and attempts),
  updated_at timestamptz not null default now(),
  primary key (child_id, skill)
);

create table public.answers (
  id uuid primary key, -- istemci üretir: tekrar gönderimde çift kayıt olmaz (idempotent)
  child_id uuid not null references public.children (id) on delete cascade,
  skill text not null check (skill in ('pattern', 'matrix', 'number', 'memory')),
  difficulty smallint not null check (difficulty between 1 and 5),
  correct boolean not null,
  mode text not null check (mode in ('study', 'exam')),
  answered_at timestamptz not null default now()
);
create index answers_child_time_idx on public.answers (child_id, answered_at desc);

-- İki cihaz aynı çocukla çalışırsa eski cihaz yeni özeti ezmesin: attempts geri gidemez.
create function public.skill_stats_no_downgrade() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.attempts < old.attempts then
    return null; -- güncellemeyi sessizce atla
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger skill_stats_no_downgrade before update on public.skill_stats
  for each row execute function public.skill_stats_no_downgrade();

-- Yardımcı: bu çocuk oturumdaki velinin mi? (security definer: children RLS'ine takılmadan bakar)
create function public.is_my_child(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.children where id = cid and parent_id = auth.uid());
$$;
revoke execute on function public.is_my_child(uuid) from public, anon;
grant execute on function public.is_my_child(uuid) to authenticated;

alter table public.children enable row level security;
alter table public.skill_stats enable row level security;
alter table public.answers enable row level security;

create policy children_own on public.children for all to authenticated
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());

create policy skill_stats_own on public.skill_stats for all to authenticated
  using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

-- Cevap günlüğü yalnızca eklenir ve okunur; güncelleme/silme yok.
create policy answers_select_own on public.answers for select to authenticated
  using (public.is_my_child(child_id));
create policy answers_insert_own on public.answers for insert to authenticated
  with check (public.is_my_child(child_id));
