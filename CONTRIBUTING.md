# Birlikte çalışma kuralları

İki geliştiriciyiz; amaç birbirimizin işini bozmadan hızlı ilerlemek.

## Dal ve PR akışı

1. Başlamadan güncelle: `git switch master && git pull`
2. İş başına bir dal aç: `feat/veli-pin`, `fix/bellek-sayaci`, `chore/ci` (küçük harf, Türkçe olabilir).
3. Küçük ve tek konulu commit'ler. Mesaj Türkçe, ne yapıldığını söylesin: `Veli paneline PIN kapısı ekle`.
4. Dalı gönder, **PR aç**. Şablondaki kontrol listesini doldur.
5. **CI yeşil olmadan ve diğer geliştirici onaylamadan birleştirme yok.** Birleştirme: *Squash and merge*.
6. `master`'a doğrudan push yok. Uzun süren dalda `git pull --rebase origin master` ile güncel kal.

Aynı dosyalarda çalışacaksanız önceden haber verin (ör. `_layout.tsx`, `types.ts`, `generators.ts`).

## Veritabanı ve migration (en önemli kısım)

İkimiz **aynı Supabase projesini** kullanıyoruz ve şu an ayrı bir geliştirme veritabanı yok. Migration
uygulandığı anda herkesi etkiler.

- Şema değişikliği yalnızca `supabase/migrations/` altında **yeni dosya** ile yapılır:
  `YYYYMMDDHHMMSS_kisa_ad.sql` (ör. `20261205143000_veli_pin.sql`). Panelden elle değişiklik yapma.
- **Uygulanmış migration dosyası asla düzenlenmez.** Düzeltme gerekiyorsa yeni migration yaz
  (`create or replace function ...`, `alter table ...`). Hangi dosyaların uygulandığı DB'de
  `ops.applied_migrations` tablosunda tutulur.
- Migration'ı uygulamadan önce PR'da yaz: "bu PR şu migration'ı içeriyor". Geri alınması zor değişiklikler
  (kolon silme, tip değiştirme) için önce diğer geliştiriciyle konuş.
- Uygulama sırası: `npm run db:migrate` → `npm run check:backend` (hepsi ✓ olmalı).
- Yeni tablo: **RLS açık** + gerekli `grant ... to authenticated` (bu projede tablolar API'ye otomatik
  açılmıyor; "permission denied for table" = GRANT eksik).
- İkiniz aynı gün migration yazarsanız: dosya adındaki zaman damgası sırayı belirler; birleştirdikten sonra
  `npm run db:migrate` eksik olanı uygular. Aynı tabloyu değiştiriyorsanız önce konuşun.

## Sırlar

- Repoya asla girmez: `.env`, `supabase/.env`, anahtar dosyaları, veritabanı adresi/şifresi.
- Paylaşım şifre yöneticisiyle; sohbete veya e-postaya yazılmaz.
- Commit öncesi `git diff --cached` ile kontrol et. Yanlışlıkla gönderilen sır **geri alınamaz**: hemen
  yenilenmeli (Supabase'de şifre/anahtar sıfırlanır).

## Kod kuralları (kısa)

- `src/core/` saf TypeScript: React/Supabase import etmez, birim testle doğrulanır.
- **Yeni soru türü / kuralı:** üreteç + `generators.test.ts` içindeki bağımsız çözücüye kural. Her soruda
  tam bir seçenek doğru olmalı (test 200 tohum dener).
- **Yeni beceri:** `src/core/types.ts` (SKILLS + etiket) + üreteç veya soru bankası + test + DB'de `skill`
  CHECK kısıtları (migration).
- Türkçe metin: `textTransform: 'uppercase'` kullanma ("i" → "I" hatası); büyük harf gerekiyorsa yazının kendisini
  büyük yaz.
- Ayrıntılı tuzaklar listesi: [`CLAUDE.md`](CLAUDE.md) → "Kurallar ve tuzaklar".

## Test hesapları

`npm run check:backend` gerçek veritabanında geçici test velileri açar ve sonunda siler. Elle test için
hesap açtıysan işin bitince Supabase → Authentication → Users'tan sil.

## AI araçları (isteğe bağlı)

Geliştirme sırasında Claude Code (proje kuralları `CLAUDE.md`), Codex (salt-okunur kod denetimi) ve
Gemini/Antigravity CLI (soru üretimi) kullanılıyor. Kullanmak zorunlu değil; kullanırsan da üretilen kod
normal PR sürecinden geçer.
