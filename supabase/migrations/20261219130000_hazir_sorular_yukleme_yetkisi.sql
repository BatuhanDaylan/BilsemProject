-- Yükleme betiği (scripts/hazir-sorular/yukle.mjs) servis anahtarıyla yazar; bu projede tablolar API rollerine
-- otomatik açılmadığı için service_role'e açıkça yetki ver. Uygulama (authenticated) yine yalnızca okur.
grant select, insert, update on public.ready_questions to service_role;
grant select, insert on public.questions to service_role;
