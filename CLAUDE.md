# Bilsem

BİLSEM tanılama sınavına hazırlanan 1-3. sınıf çocuklar için sınav hazırlık uygulaması; zayıf alana göre
uyarlanan çalışma öncelikli. Yol haritası: `ROADMAP.md`. Expo kuralları: `AGENTS.md`.

## Yığın
- Expo SDK 58 + Expo Router (`src/app/`) + TypeScript, react-native-svg; Jest (jest-expo).
- Faz 0: veri cihazda (AsyncStorage). Faz 1'de Supabase (DECISIONS.md #2).

## Yapı
- `src/core/` — saf TS, UI'sız test edilir: `generators.ts` (prosedürel sorular), `adaptive.ts` (uyarlama
  motoru), `exam.ts`, `storage.ts`. Testler `src/core/__tests__/`.
- `src/components/`, `src/state/progress.tsx` (profil context), `src/app/` (ekranlar).

## Komutlar
- Çalıştır: `npx expo start` (web: `npx expo start --web`, Android: `npm run android`)
- Test: `npm test` · Tip: `npm run typecheck` · Lint: `npx expo lint` · Paket ekle: `npx expo install <paket>`

## Kurallar ve tuzaklar
- Her soruda **tam bir** seçenek kurala uymalı; `generators.test.ts` bağımsız çözücüyle 200 tohum dener.
  Yeni soru türü/kuralı ekleyince çözücüye de kuralını ekle (ör. 2,3,5,8 hem artan fark hem Fibonacci idi).
- Döndürme yalnızca ok/üçgende anlamlı (kare 90° dönünce aynı görünür) → `ROTATABLE`.
- React Compiler açık: render'da `Date.now()`/RNG için `useMemo` değil `useState(() => ...)` kullan (lint hatası).
- TS 6 `@types` paketlerini otomatik yüklemez → `tsconfig.json`'da `"types": ["jest"]`.
- `cond && <X/>` false döndürür; `children ?? yedek` kalıbında `cond ? <X/> : undefined` kullan.
- `textTransform: 'uppercase'` kullanma (Türkçe "i" sorunu; `_skills/_turkce_metin_isleme.md`).
