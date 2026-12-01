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
