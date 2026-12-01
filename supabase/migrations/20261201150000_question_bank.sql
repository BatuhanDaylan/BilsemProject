-- Soru bankası: AI ile üretilen (veya elle yazılan) sorular, insan onayından geçmeden uygulamaya çıkmaz.
-- Üretim/onay yalnızca geliştirici script'lerinden (doğrudan DB bağlantısı); uygulama yalnızca onaylıyı okur.

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  skill text not null check (skill in ('verbal')),
  difficulty smallint not null check (difficulty between 1 and 5),
  instruction text not null check (char_length(instruction) between 1 and 80),
  content text not null check (char_length(content) between 1 and 160),
  options text[] not null check (array_length(options, 1) = 4),
  answer_index smallint not null check (answer_index between 0 and 3),
  explanation text not null check (char_length(explanation) between 1 and 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  source text not null default 'manual', -- ör. 'gemini:gemini-flash-latest'
  dedupe_key text not null unique,        -- katlanmış yönerge+içerik: aynı soru iki kez girmez
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);
create index questions_status_skill_idx on public.questions (status, skill);

alter table public.questions enable row level security;
create policy questions_read_approved on public.questions for select to authenticated using (status = 'approved');
grant select on public.questions to authenticated; -- insert/update yok: onayı uygulama değiştiremez

-- Yeni beceri: sözel akıl yürütme.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal'));
