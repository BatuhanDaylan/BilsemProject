# Bilsem

BİLSEM tanılama sınavına hazırlanan 1-3. sınıf çocuklar için sınav hazırlık uygulaması; zayıf alana göre
uyarlanan çalışma öncelikli. Yol haritası: `ROADMAP.md`. Expo kuralları: `AGENTS.md`.

## Yığın
- Expo SDK 58 + Expo Router (`src/app/`) + TypeScript, react-native-svg; Jest (jest-expo).
- Supabase (Auth + Postgres/RLS): şema `supabase/migrations/`, model DECISIONS.md #3. `.env` için `.env.example`.
  Migration: `npm run db:migrate` (bağlantı `supabase/.env` → `SUPABASE_DB_URL`, Session pooler; git dışı).

## Yapı
- `src/core/` — saf TS, UI'sız test edilir: `generators.ts` (prosedürel sorular), `adaptive.ts` (uyarlama
  motoru), `next.ts` (sıradaki soru: prosedürel veya banka), `bank.ts` + `bankValidation.ts` (onaylı AI soruları),
  `exam.ts`, `report.ts` (veli paneli hesapları), `storage.ts` (çocuk başına önbellek). Testler `src/core/__tests__/`.
- `src/data/` — Supabase istemcisi, sorgular (`remote.ts`), çevrimdışı kuyruk (`outbox.ts` bağlar, mantık
  `outboxCore.ts`: bağımlılıksız, birim testli). Kalıcı DB hatası (22xxx/23xxx/42501) kaydı atar, geçici hata tutar.
- `src/state/` — `session.tsx` (veli oturumu + seçili çocuk), `progress.tsx` (çocuğun profili).
- `src/app/` — `_layout.tsx` içinde iç içe `Stack.Protected`: sign-in → children/parent (veli) → uygulama (çocuk).
  Veli paneli (`parent.tsx`) sayıları sunucuda `child_report()` SQL fonksiyonundan alır (cevap günlüğü, İstanbul günleri).

## Komutlar
- Çalıştır: `npx expo start` (web: `npx expo start --web`, Android: `npm run android`)
- Soru bankası: `npm run bank:generate [-- --count 20]` (Gemini → pending) · `npm run bank:review` (etkileşimli onay)
  (HTTPS + `SUPABASE_SERVICE_ROLE_KEY`: bazı ağlar Postgres portu 5432/6543'ü kapatıyor; `db:migrate` o ağda çalışmaz)
- Konu testleri: `npm run testler:olustur` (kuru plan) · `-- --yukle` (frozen_questions + tests; DECISIONS #8). Betik `src/core`'u
  `scripts/testler/ts-cozumle.mjs` kancasıyla çalıştırır (Node uzantısız içe aktarmayı çözmez).
- Soru sesleri: `npm run ses:uret [-- --kuru]` → veritabanındaki soruları ElevenLabs v4 (Gökçe Deniz) ile `assets/sesler/`e üretir,
  `src/components/speechClips.ts` haritasını yazar (anahtar = ekrandaki metnin özeti, okunuş `scripts/ses/okunus.mjs`). Yeni soru
  onaylanınca yeniden çalıştır; yalnızca yeni/değişen parçalar ücretlenir. Hazır sesi olmayan parça cihaz sesiyle okunur.
  Tuzaklar: TTS'e üslup talimatı ("Say warmly: …") yazma, model talimatı da okuyor. Okunuşta rakam bırakma: "47." sıra sayısı
  ("kırk yedinci") okunur → yazıya çevrilir. Tek kelimelik şık sesleri `previous_text` bağlamıyla üretilir.
- Test: `npm test` · Backend uçtan uca: `npm run check:backend` (gerçek Supabase'e test velileri açar, sonunda siler) · Tip: `npm run typecheck` · Lint: `npx expo lint` · Paket ekle: `npx expo install <paket>`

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
- Auth kapısı: `loading` bitene kadar Stack HİÇ kurulmaz (`return null`, splash görünür). Yanlış durumla kurulursa
  guard'lar yönlendirir → açılan adres kaybolur. Guard düşünce Expo Router'ın seçtiği "ilk erişilebilir ekran"
  belgelenmemiş (sıra/alfabe değil; /parent'a düşüyordu) → ona güvenme: `index` giriş grubunda, çocuk yoksa kendisi
  `<Redirect href="/children">` yapar.
- Effect içinde senkron setState lint hatasıdır (React Compiler): durumu türet (bkz. `session.tsx` stored/userId).
- Yeni tablo eklerken `grant ... to authenticated` yaz: bu projede tablolar API rollerine otomatik açılmıyor
  ("permission denied for table" = GRANT eksik; RLS reddi "row-level security" der).
- Yeni beceri eklemek: `types.ts` (SKILLS/etiket) + üreteç + test çözücüsü + DB `skill` CHECK kısıtları (migration).
- Soru denetimi: `/katalog?skill=<beceri>` (yalnız `__DEV__`) her tipin zorluk 1/3/5 örneğini doğru cevap yeşil
  çerçeveli çizer. Ekran görüntüsünü **412 px genişlikte** al (çizimler pencere genişliğine göre boyutlanır; geniş
  pencerede taşar, web'de `adjustsFontSizeToFit` çalışmaz → sayı kesik görünür: bunlar katalog yanılsaması).
- Emülatörde Expo Go "Downloading 99.9%"da takılırsa (10.0.2.2 ağı son baytlarda duruyor): `adb reverse tcp:8081 tcp:8081` yapıp
  `exp://127.0.0.1:8081/--/katalog?skill=…&variant=…` ile aç. Metro'yu/emülatörü yeniden başlatmak çözmüyor.
- Örüntüde boşluk, grup uzunlukları tekrarla kesinleşmeden gelmemeli (AAABB?A iki türlü okunur): `patternAmbiguity.test.ts`.
- Şekil sorularında karşılaştırma `shapeKey` ile (kaydırmadan bağımsız); kaydırılmış doğru şekil de "doğru" görünür.
- `bankValidation.ts` Node script'i tarafından da doğrudan içe aktarılır (Node 24 TS çalıştırır): yalnızca
  `import type`, path alias yok, enum yok.
