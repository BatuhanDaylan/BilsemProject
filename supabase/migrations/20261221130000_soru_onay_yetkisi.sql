-- Onay betiği (scripts/review-questions.mjs) HTTPS üzerinden servis anahtarıyla çalışır; yalnız onay sütunlarını
-- değiştirebilir (soru metni/cevabı değil). Uygulama (authenticated) yine yalnızca onaylıyı okur.
grant update (status, reviewed_at, review_note) on public.questions to service_role;
