-- Tablo yetkileri. Yeni Supabase projelerinde SQL ile açılan tablolar API rollerine otomatik
-- açılmayabilir ("permission denied for table"). Yetkiyi açıkça ver; satır erişimini RLS sınırlar.
-- anon (giriş yapmamış) rolüne hiçbir yetki verilmez.
grant usage on schema public to authenticated;

grant select, insert, update, delete on public.children to authenticated;
grant select, insert, update on public.skill_stats to authenticated; -- upsert = insert + update
grant select, insert on public.answers to authenticated;             -- günlük: güncelleme/silme yok
