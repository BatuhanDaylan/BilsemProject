# Mimari Karar Kayıtları

Her kayıt: bağlam, karar, neden, bedeli. Kararı kanıtlayan test/ölçüm varsa **Kanıt** ekle.
Değişen karar silinmez; yeni kayıt açılır ve eskisine "→ #N ile değişti" yazılır.

## 1. Yığın seçimi ertelendi → #2 ile değişti
**Bağlam:** Proje 2026-12-01'de başlatıldı; amaç (BİLSEM sınav hazırlık uygulaması) belli, platform (mobil/web) ve backend henüz netleşmedi.
**Karar:** Şimdilik yalnızca iskelet (CLAUDE.md, DECISIONS.md, .gitignore, git). Yığın seçilince yeni karar kaydı açılacak ve bu kayda "→ #N ile değişti" yazılacak.
**Neden:** Platform kararı vermeden araç çalıştırmak (create-expo-app, npm create vite vb.) geri alınması zahmetli dosya üretir. Değerlendirilen seçenekler: Expo + Supabase (mobil), React (Vite) + Supabase (web), React (Vite) + .NET API.
**Bedeli:** Çalıştırılabilir kod yok; Komutlar bölümü boş.

## 2. Yığın: Expo (React Native + TypeScript), Faz 1'de Supabase
**Bağlam:** Pazar analizi (ROADMAP.md) sonrası: hedef mobil + tablet, uyarlanan çalışma öncelikli, 2 kişi, ertesi sabaha çalışan prototip.
**Karar:** Expo SDK + Expo Router + TypeScript; görsel sorular react-native-svg; çekirdek (soru üreteçleri, uyarlama motoru) saf TS + Jest. Faz 0'da veri cihazda (AsyncStorage), Faz 1'de Supabase (Auth, Postgres+RLS), AI soru üretimi Edge Function üzerinden Gemini, Faz 2'de RevenueCat.
**Neden:** Uygulama ağırlıkla soru akışı/veri/veli paneli → Unity yavaş ve entegrasyonu zahmetli; Flutter eşdeğer ama Dart öğrenme maliyeti ve bilgi tabanında Expo+Supabase desenleri hazır; web tablet sınav deneyimine uzak. Saf TS çekirdek iki kişinin paralel çalışmasını ve UI'sız test edilmesini sağlar.
**Bedeli:** Ağır oyun grafiği gerekirse Skia/Reanimated sınırına takılabiliriz; Supabase'e bağımlılık.

## 3. Supabase veri modeli: veli hesabı, çocuk profili, çevrimdışı kuyruk
**Bağlam:** Faz 1: ilerleme cihazlar arası senkron olmalı; kullanıcı çocuk (KVKK), tablet çoğu zaman çevrimdışı.
**Karar:** Yalnızca veli Supabase Auth hesabı açar; çocuk `children` satırıdır (takma ad + sınıf, e-posta yok). Her tabloda RLS: yalnızca çocuğun velisi okur/yazar (`is_my_child`). `skill_stats` hızlı okunan özet, `answers` yalnızca eklenen günlük (veli raporu kaynağı). Yetenek hesabı istemcide (`adaptive.ts`); cevaplar önce AsyncStorage kuyruğuna (`data/outbox.ts`), sonra sunucuya. İstemci UUID'si ile cevap gönderimi idempotent. Cihaz/sunucu birleştirmesi beceri başına çok `attempts` olan kazanır; DB trigger'ı attempts'ı geri götüren güncellemeyi atlar.
**Neden:** Çocuk hesabı açmak hem KVKK yükü hem gereksiz; Elo formülünü SQL'de tekrarlamak iki kaynak yaratırdı. attempts monoton olduğu için saat senkronu gerekmeden kesin birleştirme sağlar.
**Kanıt:** `npm run check:backend` (RLS, trigger, kısıtlar, idempotent cevap, toplu eklemenin atomik olduğu); `mergeProfiles`/`sanitizeProfile`/`outboxCore` birim testleri.
**Kuyruk:** Toplu ekleme atomik olduğundan tek bozuk satır tüm kuyruğu kilitlerdi → kalıcı hatada satır satır gönderilir, DB'nin reddettiği (22xxx/23xxx/42501) atılır; ağ/oturum hataları kuyrukta kalır.
**Bedeli:** Aynı çocuk iki cihazda **aynı anda** çalışırsa bir cihazın birkaç cevabı özetten düşebilir (günlükte kalır). Oturum AsyncStorage'da şifresiz durur (Supabase örneğindeki SecureStore şifrelemesi Faz 2'ye).
