-- Numaralı konu testleri (DECISIONS.md #8): Konular → konu → Test 1..N (10 soru, kilitli).
-- Sorular önceden dondurulur: üreteç çıktısı (frozen_questions) + hazır sorular (ready_questions) + sözel banka
-- (questions). Testleri scripts/testler/ betikleri yazar (service_role); uygulama yalnızca okur.

-- 1) Üreteçten dondurulmuş sorular: payload uygulamanın Question biçimi (id hariç).
create table public.frozen_questions (
  id text primary key check (id ~ '^g-[a-z]+-[0-9]{4,6}$'),
  skill text not null
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path')),
  variant text not null check (variant ~ '^[a-z0-9-]{1,30}$'),
  difficulty smallint not null check (difficulty between 1 and 5),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 20000),
  seed bigint not null,
  generator_version text not null check (char_length(generator_version) between 1 and 40),
  status text not null default 'approved' check (status in ('approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- 2) Testler: sıralı 10 soru başvurusu. r:<ready id> · g:<frozen id> · b:<questions uuid>
create table public.tests (
  id text primary key check (id ~ '^[a-z]+-[0-9]{2}$'),
  skill text not null
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path')),
  number smallint not null check (number between 1 and 99),
  difficulty smallint not null check (difficulty between 1 and 5),
  items text[] not null check (cardinality(items) = 10),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (skill, number)
);

-- 3) Çocuğun test sonuçları: en iyi sonuç (kilit: önceki test ≥1 yıldız).
create table public.test_results (
  child_id uuid not null references public.children (id) on delete cascade,
  test_id text not null references public.tests (id) on delete cascade,
  best_correct smallint not null check (best_correct between 0 and 10),
  -- Yıldız doğru sayısından türer (topicTest.ts starsFor ile aynı eşikler): istemci tutarsız yazamaz.
  best_stars smallint not null check (
    best_stars = case when best_correct >= 9 then 3 when best_correct >= 7 then 2 when best_correct >= 4 then 1 else 0 end),
  attempts integer not null check (attempts >= 1),
  updated_at timestamptz not null default now(),
  primary key (child_id, test_id)
);

-- İki cihaz/yeniden gönderim: en iyi sonuç ve deneme sayısı geriye gitmez.
create function public.test_results_keep_best() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.best_correct < old.best_correct then
    new.best_correct := old.best_correct;
    new.best_stars := old.best_stars;
  end if;
  new.attempts := greatest(new.attempts, old.attempts);
  new.updated_at := now();
  return new;
end;
$$;
create trigger test_results_keep_best before update on public.test_results
  for each row execute function public.test_results_keep_best();

-- 4) Cevap günlüğünde hangi testte verildiği (veli paneli). Eski sürümler null gönderir.
alter table public.answers add column test_id text check (test_id ~ '^[a-z]+-[0-9]{2}$');

alter table public.frozen_questions enable row level security;
alter table public.tests enable row level security;
alter table public.test_results enable row level security;

create policy frozen_questions_read_approved on public.frozen_questions for select to authenticated
  using (status = 'approved');
create policy tests_read_active on public.tests for select to authenticated using (active);
create policy test_results_own on public.test_results for all to authenticated
  using (public.is_my_child(child_id)) with check (public.is_my_child(child_id));

-- Bu projede tablolar API rollerine otomatik açılmıyor: yetkiler açıkça.
grant select on public.frozen_questions, public.tests to authenticated;
grant select, insert, update on public.test_results to authenticated; -- upsert = insert + update
grant select, insert, update on public.frozen_questions, public.tests to service_role;
