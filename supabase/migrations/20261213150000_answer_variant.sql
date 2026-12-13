-- Üçüncü etiket düzeyi: soru tipi (src/core/variants.ts). Eski sürümler göndermez → boş olabilir.
-- Tip başarısı ayrı tabloda tutulmaz; cevap günlüğünden hesaplanır (tek kaynak, cihazlar arası çakışma yok).
alter table public.answers
  add column variant text check (variant ~ '^[a-z0-9-]{1,30}$');

-- Çocuğun beceri+tip bazında deneme/doğru sayıları. security invoker: answers RLS'i yalnızca velinin çocuğunu gösterir.
create function public.variant_stats(cid uuid)
returns table (skill text, variant text, attempts int, correct int)
language sql stable security invoker set search_path = public as $$
  select skill, variant, count(*)::int, count(*) filter (where correct)::int
  from public.answers
  where child_id = cid and variant is not null
  group by skill, variant;
$$;
revoke execute on function public.variant_stats(uuid) from public, anon;
grant execute on function public.variant_stats(uuid) to authenticated;
