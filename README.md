# Bilsem Hazırlık

BİLSEM tanılama sınavına hazırlanan 1-3. sınıf (6-9 yaş) çocuklar için tablet öncelikli sınav hazırlık
uygulaması. Çocuğun zayıf olduğu beceriyi tespit edip ona göre uyarlanan çalışma sunar; veli, ilerlemeyi
veli panelinden izler.

## Özellikler

- **7 beceri:** şekil örüntüsü, matris tamamlama, sayı örüntüsü, görsel bellek, ayna simetrisi, zihinsel
  döndürme (kodla sınırsız üretilir) ve sözel akıl yürütme (AI ile üretilip insan onayından geçen soru bankası).
- **Uyarlanan çalışma:** her cevaptan sonra beceri puanı güncellenir; sıradaki soru zayıf alandan, ~%70 başarı
  hedefli zorlukta gelir.
- **Deneme sınavı:** süreli, karışık, soru başına geri bildirimsiz (gerçek sınav gibi).
- **Veli hesabı + çocuk profilleri:** çocuktan e-posta istenmez (yalnızca takma ad + sınıf).
- **Çevrimdışı çalışır:** cevaplar cihazda kuyruğa alınır, bağlantı gelince gönderilir.
- **Veli paneli:** haftalık özet, günlük grafik, beceri gidişi, odak önerisi.

## Teknoloji

| Katman | Seçim |
|---|---|
| Uygulama | Expo SDK 58, Expo Router, React Native, TypeScript, react-native-svg |
| Backend | Supabase (Auth, Postgres + RLS) |
| Test | Jest (jest-expo); `scripts/check-backend.mjs` ile gerçek veritabanına uçtan uca kontroller |
| CI | GitHub Actions: her PR'da tip denetimi, lint, birim testleri |

Mimari kararların gerekçeleri: [`DECISIONS.md`](DECISIONS.md) · Yol haritası: [`ROADMAP.md`](ROADMAP.md)

## Kurulum

**Gerekenler:** Node.js 24 (`.nvmrc`), Git. Telefonda/tablette denemek için Expo Go veya Android emülatörü.

```bash
git clone https://github.com/BatuhanDaylan/BilsemProject.git
cd BilsemProject
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

`.env` dosyasını doldur (Supabase → Project Settings → API Keys):

```
EXPO_PUBLIC_SUPABASE_URL=https://<proje-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
```

> Publishable key uygulamanın içine gömülür ve paylaşılabilir; koruma veritabanındaki RLS kurallarındadır.
> **`secret` / `service_role` anahtarını asla `.env`'ye ya da repoya koyma.**

Çalıştır:

```bash
npx expo start      # w: web, a: Android emülatörü, QR: Expo Go
```

### Veritabanı erişimi (migration ve soru üretimi için)

Uygulamayı çalıştırmak için gerekmez. Şema değiştirecek veya soru bankasıyla çalışacaksan
`supabase/.env` dosyasını oluştur:

```
SUPABASE_DB_URL=postgresql://postgres.<proje-ref>:<şifre>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres
```

Bu adres veritabanı şifresini içerir: **proje sahibinden şifre yöneticisiyle** al; sohbete, e-postaya, repoya
yazma. Supabase paneline erişim için proje sahibinin seni Supabase organizasyonuna davet etmesi gerekir.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npx expo start` | Geliştirme sunucusu |
| `npm test` | Birim testleri (soru üreteçleri, uyarlama motoru, kuyruk, rapor) |
| `npm run typecheck` | TypeScript tip denetimi |
| `npx expo lint` | Lint |
| `npm run db:migrate` | Bekleyen `supabase/migrations/*.sql` dosyalarını uygular |
| `npm run check:backend` | Gerçek Supabase'e karşı RLS, kısıt ve fonksiyon kontrolleri (test hesaplarını sonunda siler) |
| `npm run bank:generate` | Sözel soru üretir (onay bekliyor olarak kaydeder) |
| `npm run bank:review` | Onay bekleyen soruları tek tek incele / onayla |

## Proje yapısı

```
src/
  app/          Ekranlar (Expo Router). _layout.tsx: giriş kapısı (veli → çocuk → uygulama)
  components/   Arayüz bileşenleri (soru kartı, SVG şekiller, grafik)
  core/         Saf TypeScript, arayüzsüz test edilir: soru üreteçleri, uyarlama motoru, soru bankası, rapor
  data/         Supabase istemcisi, sorgular, çevrimdışı cevap kuyruğu
  state/        Oturum, seçili çocuk, ilerleme, soru bankası
supabase/
  migrations/   Şema (sırayla uygulanır, uygulanmış dosya değiştirilmez)
  migrate.mjs   Migration aracı
scripts/        Backend kontrolleri, soru üretimi ve inceleme
```

## Katkı

Dal akışı, PR kuralları, migration ve soru türü ekleme kuralları: [`CONTRIBUTING.md`](CONTRIBUTING.md).
Expo'ya özel kurallar: [`AGENTS.md`](AGENTS.md). Claude Code kullanıyorsan proje kuralları [`CLAUDE.md`](CLAUDE.md)'de.

## Lisans

Özel proje. Tüm hakları saklıdır.
