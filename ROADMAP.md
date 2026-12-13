# Bilsem — Yol Haritası

Güncelleme: 2026-12-02. Ekip: 2 kişi, tam zamanlı.

## Pazar özeti (2026-12-01 araştırması)
- **Sınav:** 1-3. sınıf; genel zihinsel + resim + müzik. Aday gösterme (Kasım) → tablet ön değerlendirme
  (geçen yıl 15 Ara–20 Şub) → bireysel değerlendirme (Nis–Haz). 2026-27 takvimi doğrulanmadı — MEB kılavuzuna bak.
- **Rakipler:** Bilsem Online ve BilsemTeknik (100K+ indirme), Bilsem Plus (50K+, $9.99/ay), Bilsem Prime
  ($59.99/yıl), Bilsev, Bilsem Zeka, MentalUP (genel zeka oyunu).
- **Masa bahsi (herkeste var):** soru bankası, deneme, zeka oyunları, ilerleme takibi, veli paneli.
- **Boşluk / farkımız:** (1) zayıf alana göre gerçekten uyarlanan çalışma, (2) tablet sınavını taklit eden
  simülasyon, (3) resim/müzik alanları, (4) sezon dışı "zeka gelişimi" modu.
- **Yığın:** Rakipler açıklamıyor; birkaçının paket adı Unity kalıbında (çıkarım, doğrulanmadı).

## Önerilen yığın (onay bekliyor → DECISIONS.md)
**Expo (React Native + TypeScript) + Supabase**, tablet-öncelikli yatay düzen.
- Uygulama çoğunlukla soru/akış/veri; Unity'ye gerek yok. Görsel sorular ve mini oyunlar `react-native-svg`
  + Reanimated ile çizilir.
- Tek kod tabanı iOS/Android/tablet; Supabase auth + veritabanı + depolama backend yazmadan.
- Uyarlama motoru ve soru üreteçleri saf TypeScript → UI'dan bağımsız test edilir.

## Faz 0 — Prototip (bu gece, yarın sabah demo) — ✅ ilk sürüm 2026-12-01
Durum: 4 soru türü × 5 zorluk, uyarlanan çalışma, 20 soruluk süreli deneme, sonuç + beceri haritası,
cihazda kayıt. 30 birim testi geçiyor; web'de tablet (1280×800) ve telefon (390×844) düzeninde elle
doğrulandı. **Android/iOS cihazda henüz denenmedi.** (ilk sürüm; güncel durum Faz 1'de)
Hedef: tablette açılan, uyarlanan çalışmayı gösteren uçtan uca akış. **Backend yok, giriş yok, veri cihazda.**

| Kişi A — çekirdek (saf TS + test) | Kişi B — arayüz |
|---|---|
| Soru modeli (`type, skill, difficulty, prompt, options, answer`) | Expo projesi, yatay tablet düzeni, Expo Router |
| 4 prosedürel üreteç: şekil örüntüsü, 3×3 matris tamamlama, sayı örüntüsü, görsel bellek | Soru ekranı (SVG ile çizim, seçenek dokunma, geri bildirim) |
| Uyarlama motoru: beceri başına puan; en zayıf beceriden, ~%70 başarı hedefli zorlukta soru seç | Ana ekran: "Çalış" (uyarlanan) ve "Deneme" (20 soru, süreli) |
| Birim testleri (üreteç doğru cevabı üretiyor mu, motor zayıfı seçiyor mu) | Sonuç ekranı: beceri bazlı başarı çubukları; AsyncStorage ile kayıt |

**Bitti sayılır:** tablet/emülatörde 20 soruluk deneme biter, sonuç ekranı zayıf beceriyi gösterir,
"Çalış" modu o beceriden daha çok soru getirir. Saat ~03:00'te kapsam kesimi: bellek sorusu yetişmezse çıkar.

## Faz 1 — MVP (Aralık, ~2 hafta) → sezon içinde mağazada olmak
Durum (2026-12-02): ✅ Supabase (veli/çocuk/RLS/çevrimdışı kuyruk) · ✅ 7 beceri (ayna, döndürme, sözel eklendi) ·
✅ AI soru üretimi (Antigravity CLI / `agy` ile çalışıyor; 10 sözel soru onay bekliyor) + onay script'leri ·
✅ veli paneli · ✅ deneme: 49 soru, kolaydan zora, soru başına 60 sn, geri dönüş yok (5 kategori payı 12/12/10/8/7; sözel bankada ≥5 soru varsa Sözel ve Sayısal kategorisine katılır) ·
✅ 88 birim testi (master) · ⏳ kapalı test
Açık işler: hesap/çocuk silme, şifremi unuttum, veli kapısı, mağaza ayarları (`app.json`), e-posta onayı.
- Supabase: veli hesabı + çocuk profilleri (KVKK: veri veliye ait, çocukta e-posta yok), ilerleme senkronu.
- Soru türlerini ~10'a çıkar: prosedürel (örüntü/matris/sayı/simetri/döndürme) + AI üretimi (Gemini) +
  elle onay kuyruğu (sözel/mantık/dikkat). Onaylanmayan soru yayına çıkmaz.
- Veli paneli: beceri haritası, haftalık rapor.
- Kapalı test: TestFlight + Play iç test, 10-20 aile.

## Faz 2 — Sezon (Ocak–Şubat)
- Tablet sınav simülasyonu (gerçek akış, süre, arayüz).
- Mini zeka oyunları (dikkat, bellek), XP/rozet.
- Abonelik (RevenueCat), ücretsiz katman: günlük test + 1 deneme.
- Mağaza "Çocuklar/Aileler" politikaları: reklam yok, 3. parti analitik yok/kısıtlı, veli kapısı (PIN).

## Faz 3 — Sezon sonrası (Mart+)
- Bireysel değerlendirme hazırlığı; resim ve müzik alanları.
- Sezon dışı "zeka gelişimi" modu (elde tutma).
- Öğretmen/kurum paneli (web).

## Riskler
- **Zaman:** Tablet aşaması muhtemelen Aralık ortası başlıyor; mağaza incelemesi günler sürebilir.
- **İçerik doğruluğu:** Yanlış cevaplı soru güveni öldürür → prosedürel üreteçlere test, AI sorusuna insan onayı.
- **Çocuk verisi:** KVKK + Apple/Google çocuk politikaları; başta doğru tasarla, sonradan düzeltmesi pahalı.
- **Resmi soru tipleri belirsiz:** MEB alt testleri yayımlamıyor; tür listesi beta kullanıcı geri bildirimiyle güncellenmeli.
