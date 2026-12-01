-- Şema kurulduktan sonra SQL Editor'de çalıştır. Hepsi "evet" ise kurulum tamam.
select 'children tablosu' as kontrol, case when to_regclass('public.children') is not null then 'evet' else 'HAYIR' end as sonuc
union all
select 'skill_stats tablosu', case when to_regclass('public.skill_stats') is not null then 'evet' else 'HAYIR' end
union all
select 'answers tablosu', case when to_regclass('public.answers') is not null then 'evet' else 'HAYIR' end
union all
select 'RLS 3 tabloda açık', case when (
  select count(*) from pg_class
  where relnamespace = 'public'::regnamespace and relname in ('children', 'skill_stats', 'answers') and relrowsecurity
) = 3 then 'evet' else 'HAYIR' end
union all
select 'RLS politikaları (4 adet)', case when (
  select count(*) from pg_policies where schemaname = 'public'
) = 4 then 'evet' else 'HAYIR' end
union all
select 'authenticated rolü tablolara yetkili', case when
  has_table_privilege('authenticated', 'public.children', 'INSERT')
  and has_table_privilege('authenticated', 'public.skill_stats', 'UPDATE')
  and has_table_privilege('authenticated', 'public.answers', 'INSERT')
then 'evet' else 'HAYIR' end
union all
select 'attempts geri gidemez trigger''ı', case when exists (
  select 1 from pg_trigger where tgname = 'skill_stats_no_downgrade'
) then 'evet' else 'HAYIR' end;
