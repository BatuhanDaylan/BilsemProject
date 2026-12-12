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

## 4. AI soru üretimi: geliştirici script'i + insan onayı (Edge Function değil) — #2'nin AI kısmını değiştirir
**Bağlam:** Sözel akıl yürütme soruları (benzetme, farklı olan, sınıflandırma) prosedürel üretilemez; LLM gerekir. Çocuğa yanlış/belirsiz soru gitmemeli.
**Karar:** `npm run bank:generate` (geliştirici makinesi) Gemini'den yapılandırılmış JSON (responseSchema) alır, `src/core/bankValidation.ts` ile doğrular, tekrarları (`dedupe_key`, Türkçe katlama) eler ve `questions` tablosuna `pending` yazar. `npm run bank:review` ile insan onaylar/reddeder. RLS: uygulama yalnızca `approved` okur; insert/update yetkisi yok. Uygulama onaylı bankayı önbelleğe alır (çevrimdışı), banka boşsa sözel beceri hiç seçilmez.
**Neden:** Üretim kullanıcı eylemi değil, toplu iş; Gemini anahtarı yalnızca geliştiricide (`supabase/.env`), uygulamaya hiç girmez. Edge Function dağıtımı (CLI girişi) bu aşamada gereksiz yük. Doğrulama tek dosyada: Node 24 TS'yi doğrudan çalıştırdığından script de uygulama da aynı kodu kullanır.
**Kanıt:** `bank.test.ts` (bozuk LLM çıktıları, karıştırmada cevap indeksi, boş bankada sözel yok); `check:backend` (veli yalnızca onaylıyı görür, ekleyemez, onaylayamaz).
**Bedeli:** Soru üretmek geliştirici işi; öğretmen onaycı için şimdilik terminal script'i (web panel Faz 2+). Anlam doğruluğu tamamen insan onayına bağlı.

## 5. Müfredat kategorileri: 22 beceri 5 ana başlıkta; karışık çalışma ve deneme kategoriye göre dağılır
**Bağlam:** Beceri başına eşit dağıtım, çok becerili alanları şişiriyor. MEB tablet sınavının resmî kategori listesi, soru sayısı ve dağılımı **yayımlanmıyor** (2026-2027 Tanılama Kılavuzu, Grup Tarama Uygulayıcı Kılavuzu). İlk sürüm 1. sınıf BİLSEM kitabının 7 alanını kullanıyordu; 2026-12-13'te kullanıcı kararıyla, velilerin ve hazırlık kaynaklarının ortak dili olan 5 başlığa geçildi (`docs/bilsem-sinav-kapsami.md`).
**Karar:** `src/core/categories.ts`: Mantıksal Akıl Yürütme (örüntü, matris, görsel benzeşim, farklı olanı bul, ilişkilendirme, figürsel eşitlik) · Görsel Algı ve Dikkat (kareyi tamamla, parçaları birleştir, görsel tamamlama, yapboz, gölge, desen tarama, gizli şifre, şekil sayma, fark bulma, biçim sabitliği, negatif şekil) · Uzamsal Düşünme (döndürme, ayna, küp sayma, kağıt katlama, kuşbakışı) · Bellek ve Kodlama (görsel bellek, şifreleme, konum hafızası) · Sözel ve Sayısal (sayı örüntüsü, sözel). Karışık çalışmada önce kategori (ağırlık = kategorideki en zayıf becerinin ağırlığı; ortalama, çok becerili kategoride zayıf beceriyi seyreltiyordu), sonra kategorideki beceri seçilir. Deneme (2026-12-13, belgedeki güncel tablet biçimine göre): 49 soru, kategori payları 12/12/10/8/7 (akıl yürütme ve görsel algı kılavuzdaki türlerin çoğunu kapsıyor), her kategoride ~1/3 kolay-orta-zor; sıra kolaydan zora; her soru 60 sn (+ ezber gösterimi), süre bitince soru boş sayılır, geri dönüş yok. Sözel bankada ≥5 soru varsa Sözel ve Sayısal kategorisine katılır.
**Neden:** 5 başlık, kılavuzdaki soru türlerinin ölçtüğü zihinsel işleve göre gruplanmış hâli ve velinin tanıdığı dil. Gölge/siluet belgede görsel algıda (uzamsalda değil); figürsel eşitlik akıl yürütme sayıldı.
**Kanıt:** `categories.test.ts` (her beceri tek kategoride, kategori odaklı seçim, karışıkta kategori dengesi), `exam.test.ts` (49 soru, kategori payları, kolaydan zora sıra, soru süresi, sözel yalnız banka doluyken), `adaptive.test.ts` zayıf beceri simülasyonu (20 tohum; 5 kategoriyle tespit oranı 7 kategoriden düşük değil).
**Bedeli:** Başlıklar dengesiz büyüklükte: Görsel Algı 11 beceri, Bellek 3; büyük kategorideki her beceri daha seyrek gelir, odaklı çalışma daha geniş. Banka boşken Sözel ve Sayısal yalnızca sayı örüntüsüdür (denemede 7 sayı sorusu); 49 soru ve 60 sn resmî değil, veli aktarımı. MEB resmî dağılım yayımlarsa ağırlıklar güncellenmeli.

## 6. Üçüncü etiket düzeyi: soru tipi (konu › alt başlık › tip); başarısı cevap günlüğünden
**Bağlam:** Zayıflık yalnızca alt başlık (beceri) düzeyinde izleniyordu; oysa bir beceride çocuk yalnızca belirli bir mekanikte (ör. Matriste "üst üste binme") zorlanabilir.
**Karar:** Her soru `variant` taşır (kimlik + Türkçe etiket `src/core/variants.ts`; 27 beceride 62 tip; kimlikler kalıcı, yalnızca eklenir). DB: `answers.variant` (CHECK'li biçim, eski sürümler için boş) ve `variant_stats(cid)` (günlükten beceri+tip sayıları, security invoker). Ayrı istatistik tablosu yok: günlük tek kaynak, cihazlar arası çakışma yok. İstemci cihaz önbelleği + sunucu birleştirmesi (anahtar başına çok denenen). `nextQuestion`, seçilen becerinin o zorlukta üretilebilen tipleri arasından az denenmiş/en zayıf olanı (Laplace düzeltmeli oran) %60 hedefler; üreteç tip parametresi almadığı için hedef gelene kadar yeniden üretir (≤40). Veli panelinde zorlandığı tipler (≥4 deneme, <%60).
**Neden:** Üreteçlere tip parametresi eklemek 27 üretecin dallarını yeniden düzenlemeyi gerektirirdi; yeniden üretme aynı dağılımı bozmadan aynı sonucu verir.
**Kanıt:** `variants.test.ts` (her soru kayıtlı tiple etiketli, ölü tip yok), `variantTargeting.test.ts` (etiket uyaranla tutarlı; zayıf tip sıklığı ~%23 → ~%53), `variantStats.test.ts`, `check:backend` (sütun, CHECK, variant_stats RLS).
**Bedeli:** Tip istatistiği bir cevap geriden gelebilir (state); seyrek tip en fazla 40 yeniden üretim maliyeti. Banka (sözel) tek tip.
