-- Resimli sözel sorular (1. sınıf okuyamaz): şıklar ve kavramlar resim anahtarıyla (src/core/pictures.ts).
-- Biçim uygulamada da denetlenir (bankValidation.parsePictures); bozuksa soru metin olarak gösterilir.
alter table public.questions
  add column if not exists pictures jsonb
  check (pictures is null or (jsonb_typeof(pictures) = 'object' and pg_column_size(pictures) <= 4000));
