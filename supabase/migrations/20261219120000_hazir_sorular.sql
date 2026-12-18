-- Hazır görselli sorular (scripts/hazir-sorular/: masaüstü paketleri → manifest → bu tablo + Storage).
-- Soru/görsel/şıklar paketteki gibidir; uygulama üreteç sorularıyla yarı yarıya karıştırır (src/core/ready.ts).
-- Yazma yalnızca geliştirici betiğinden (servis anahtarı); uygulama yalnızca etkin satırları okur.
create table public.ready_questions (
  id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
  skill text not null
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path')),
  variant text not null check (variant ~ '^[a-z0-9-]{1,30}$'),
  difficulty smallint not null check (difficulty between 1 and 5),
  prompt text not null check (char_length(prompt) between 1 and 200),
  note text check (note is null or char_length(note) between 1 and 300), -- resimden çıkarılan yönerge / metin soru
  image jsonb,                -- {file, w, h} | null (yalnız şıklardan oluşan sorular)
  study jsonb,                -- {image, prompt, seconds} | null (ezber soruları)
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  answer smallint not null check (answer between 0 and 5),
  explanation text,           -- paketten; şimdilik yalnızca veri (kullanıcı kararı)
  source text not null,       -- paket adı
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index ready_questions_skill_idx on public.ready_questions (skill, difficulty) where active;

alter table public.ready_questions enable row level security;
create policy ready_questions_read_active on public.ready_questions for select to authenticated using (active);
grant select on public.ready_questions to authenticated; -- insert/update yok: içerik uygulamadan değiştirilemez

-- Paketteki çok ipuçlu sözel sorular (Sözel/Sayısal paketi) 160 karakteri aşıyor.
alter table public.questions
  drop constraint questions_content_check,
  add constraint questions_content_check check (char_length(content) between 1 and 300);

-- Görseller: herkese açık okuma (genel URL ile, kimlik gerekmez), yazma yalnızca servis anahtarıyla.
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('hazir-sorular', 'hazir-sorular', true, array['image/webp'], 2097152)
on conflict (id) do nothing;
