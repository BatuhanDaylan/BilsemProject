# Bilsem

BİLSEM tanılama sınavına hazırlanan 1-3. sınıf çocuklar için sınav hazırlık uygulaması; zayıf alana göre
uyarlanan çalışma öncelikli. Yol haritası: `ROADMAP.md`. Expo kuralları: `AGENTS.md`.

## Yığın
- Expo SDK 58 + Expo Router (`src/app/`) + TypeScript, react-native-svg; Jest (jest-expo).
- Supabase (Auth + Postgres/RLS): şema `supabase/migrations/`, model DECISIONS.md #3. `.env` için `.env.example`.
  Migration: `npm run db:migrate` (bağlantı `supabase/.env` → `SUPABASE_DB_URL`, Session pooler; git dışı).

## Yapı
- `src/core/` — saf TS, UI'sız test edilir: `generators.ts` (prosedürel sorular), `adaptive.ts` (uyarlama
  motoru), `exam.ts`, `storage.ts` (çocuk başına önbellek). Testler `src/core/__tests__/`.
- `src/data/` — Supabase istemcisi, sorgular (`remote.ts`), çevrimdışı kuyruk (`outbox.ts` bağlar, mantık
  `outboxCore.ts`: bağımlılıksız, birim testli). Kalıcı DB hatası (22xxx/23xxx/42501) kaydı atar, geçici hata tutar.
- `src/state/` — `session.tsx` (veli oturumu + seçili çocuk), `progress.tsx` (çocuğun profili).
- `src/app/` — `_layout.tsx` içinde iç içe `Stack.Protected`: sign-in → children → uygulama.

## Komutlar
- Çalıştır: `npx expo start` (web: `npx expo start --web`, Android: `npm run android`)
- Test: `npm test` · Backend uçtan uca: `npm run check:backend` (gerçek Supabase'e test velileri açar) · Tip: `npm run typecheck` · Lint: `npx expo lint` · Paket ekle: `npx expo install <paket>`

## Kurallar ve tuzaklar
- Her soruda **tam bir** seçenek kurala uymalı; `generators.test.ts` bağımsız çözücüyle 200 tohum dener.
  Yeni soru türü/kuralı ekleyince çözücüye de kuralını ekle (ör. 2,3,5,8 hem artan fark hem Fibonacci idi).
- Döndürme yalnızca ok/üçgende anlamlı (kare 90° dönünce aynı görünür) → `ROTATABLE`.
- React Compiler açık: render'da `Date.now()`/RNG için `useMemo` değil `useState(() => ...)` kullan (lint hatası).
- TS 6 `@types` paketlerini otomatik yüklemez → `tsconfig.json`'da `"types": ["jest"]`.
- `cond && <X/>` false döndürür; `children ?? yedek` kalıbında `cond ? <X/> : undefined` kullan.
- `textTransform: 'uppercase'` kullanma (Türkçe "i" sorunu; `_skills/_turkce_metin_isleme.md`).
- Yeni ekran eklenince `_layout.tsx`'teki doğru `Stack.Protected` grubuna `Stack.Screen` olarak ekle; yeni rota
  tipleri ancak `expo start` sonrası üretilir (o zamana kadar tsc "not assignable" der).
- Windows'ta arka plan `expo start` durdurulsa da node alt süreci 8081'i tutabilir → eski bundle sunulur.
  Port sahibini kontrol et, süreci öldür, `--clear` ile başlat. Metro dosya değişikliğini kaçırabilir: "düzeltme
  işe yaramadı" demeden önce bundle'da yeni kodu ara (curl entry.bundle | grep) veya sunucuyu yeniden başlat.
- Auth kapısı: guard'lar `loading` bitene kadar donuk (`signedIn`/`hasChild`). Oturum gelip seçili çocuk okunmadan
  değerlendirilirse kullanıcı /children'a düşer ve orada kalır.
- Effect içinde senkron setState lint hatasıdır (React Compiler): durumu türet (bkz. `session.tsx` stored/userId).
- Yeni tablo eklerken `grant ... to authenticated` yaz: bu projede tablolar API rollerine otomatik açılmıyor
  ("permission denied for table" = GRANT eksik; RLS reddi "row-level security" der).
- Yeni beceri eklemek: `types.ts` (SKILLS/etiket) + üreteç + test çözücüsü + DB `skill` CHECK kısıtları (migration).
- Şekil sorularında karşılaştırma `shapeKey` ile (kaydırmadan bağımsız); kaydırılmış doğru şekil de "doğru" görünür.
