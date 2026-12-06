# Soru türü kataloğu

Kaynak: iki taranmış BİLSEM hazırlık belgesi (2026-12-07, Gemini analizi; 4 parça halinde). Soruları birebir
kopyalamıyoruz; mekaniği kendi prosedürel üreteçlerimizle yeniden üretiyoruz. Sayfa görüntüleri repoda yok.

# Parça 1

## Sayfa dökümü

*(Komut çalıştırılmadan `belge1-s01`–`belge1-s07` aralığı okundu; `s01` ve `s02` aynı sayfanın iki çekimi olduğundan katalog sayımları 24 tekil soru üzerindendir.)*

- belge1-s01: 4 soru (S01–04) — 2×2 Analoji: 1 görsel özellik, 1 geometrik dönüşüm, 2 kavramsal
- belge1-s02: 4 soru (S01–04, `s01` tekrarı) — 2×2 Analoji: 1 görsel özellik, 1 geometrik dönüşüm, 2 kavramsal
- belge1-s03: 4 soru (S05–08) — 2×2 Analoji: 1 görsel özellik/kesit, 1 geometrik dönüşüm, 2 kavramsal
- belge1-s04: 4 soru (S09–12) — 2×2 Analoji: 2 kavramsal, 1 görsel silüet, 1 geometrik dönüşüm
- belge1-s05: 4 soru (S13–16) — 2×2 Analoji: 3 kavramsal, 1 geometrik dönüşüm
- belge1-s06: 4 soru (S17–20) — 2×2 Analoji: 3 kavramsal, 1 geometrik dönüşüm
- belge1-s07: 4 soru (S21–24) — 2×2 Analoji: 3 kavramsal, 1 geometrik dönüşüm

---

## Tür kataloğu

### 1. Geometrik Şekil Dönüşüm Analojisi (6 tekil soru: S02, S07, S12, S16, S20, S23)
- **Yönerge**: Üst sıradaki iki şekil arasındaki değişimi bulup alt sıradaki şekle aynı kuralı uygulayarak `?` yerine gelecek şekli seç.
- **Görsel yapı**: Sağda 2×2 kutu (`A, B / C, ?`), solda 4 seçenek (`A–D`). Temel SVG ögeleri: daire, kare, beşgen, altıgen, 6 köşeli yıldız, üçgen, ok, çubuk; içi boş çizgisel veya 2 renkli (kırmızı/mor, kırmızı/siyah) dolgulu.
- **Kural**: $B = T(A)$ dönüşüm operatörü $C$'ye uygulanır: $? = T(C)$. Görülen atomik/bileşik operatörler:
  1. **Bölümlendirme / çizgi ekleme**: $T(X) = X \cup L_\theta$ (S02: yatay çizgiliye dikey çizgi ekleme; S12: boşa dik kesişen 2 eğik çap ekleme; S23: boşa sabit açılı 1 bölen doğru ekleme).
  2. **Parça eksiltme**: Çift uçlu oktan üstteki ok ucunu kaldırıp yön eksenini koruma (S07: `↖↘ → ↘`, `↙↗ → ↙`).
  3. **Renk takası**: $\text{swap}(\text{fill}, \text{stroke})$ (S16: mor kenar/kırmızı dolgu ↔ kırmızı kenar/mor dolgu).
  4. **Bileşik dönüşüm**: Yatay eksende yansıma + renk takası (S20: çubuk rengi ↔ şekil rengi takası ve üst/alt adetlerin + şekil yönünün dikey çevrilmesi: `3 üst / 1 alt → 1 üst / 3 alt`).
- **Çeldiriciler**: Dönüşümsüz orijinal ($C$'nin aynısı), üst cevabın kopyası ($B$), eksik dönüşüm (yalnızca renk takası yapıp yansıtmayı atlamak), hatalı parametre (yanlış bölme sayısı/açısı, yanlış parça adedi, doğru renk + 180° döndürme).
- **Zorluk etkenleri**: Tek operatör (çizgi ekleme, renk takası) → bileşik operatör (yansıma + renk takası + adet yerleşimi); sade şekil (daire/kare) → çok köşeli/yıldız ve eğik açı; çeldiricinin yalnızca tek özellikte ayrılması (örn. S16-D'de sadece 180° dönme).
- **Bizdeki karşılık**: `analogy`
- **Üreteç zorluğu**: **kolay** — Tüm şekil ve operatörler saf parametrik SVG ile çizilebilir; $T(C)$ tekil ve deterministiktir, çeldiriciler $T$ bileşenlerinin sistematik bozulmasıyla üretilir.

### 2. Görsel Özellik / Silüet Aktarım Analojisi (3 tekil soru: S01, S05, S11)
- **Yönerge**: Üst sıradaki iki resim arasındaki görsel eşleşme/dönüşüm kuralını alt sıradaki nesneye uygulayıp `?` kutusunu tamamla.
- **Görsel yapı**: 2×2 kutu (`A, B / C, ?`), 4 seçenek (`A–D`). Renkli/desenli nesne çiftleri (bere–eldiven), bütün–iç kesit meyveler veya nesne–paketlenmiş dış kontur (top/fil → kurdeleli hediye paketi).
- **Kural**: $B$, $A$'nın eşlenen tür/biçim dönüşümü olup görsel özniteliğini $f(A)$ korur: $\text{type}(?) = g(\text{type}(C))$ ve $f(?) = f(C)$.
  - **Renk/desen aktarımı** (S01): aynı palet + şerit/motif deseni giysi eşine aktarılır.
  - **Dış silüet aktarımı** (S11): nesnenin dış konturu (ve ana rengi) paket dokusu + kurdeleyle kaplanır.
  - **Bütün → kesit dönüşümü** (S05): nesnenin iç kesit görünümüne geçilir, dış biçim/renk kimliği korunur.
- **Çeldiriciler**: Doğru hedef türde fakat farklı renk/desenli (S01) veya farklı silüetli (S11) nesneler; üst satırdaki $B$'nin birebir tekrarı (S05).
- **Zorluk etkenleri**: Belirgin renk farkı → yakın ton/motif farkı; basit silüet (küre) → karmaşık kontur (hayvan silüeti).
- **Bizdeki karşılık**: `analogy`
- **Üreteç zorluğu**: **orta** — Renk/desen aktarımı (şablon SVG çiftlerine parametrik palet/desen basma) ve silüet paketleme (SVG `clipPath` + desen/kurdele bindirme) prosedürel yazılabilir; bütün–kesit ise küratörlü vektör çiftleri ister.

### 3. Kavramsal / Semantik İlişki Analojisi (15 tekil soru: S03, S04, S06, S08, S09, S10, S13, S14, S15, S17, S18, S19, S21, S22, S24)
- **Yönerge**: Üstteki iki resim arasındaki anlam ilişkisini bulup alttaki resimle aynı ilişkiyi kuran resmi seç.
- **Görsel yapı**: 2×2 kutu (`A, B / C, ?`), 4 seçenek (`A–D`). Metinsiz renkli illüstrasyonlar (insan/meslek, alet, hayvan, taşıt, organ, doğal nesne).
- **Kural**: Önceden tanımlı bir semantik bağıntı $R$ için $(A, B) \in R \implies (C, ?) \in R$ ve diğer 3 seçenek $\notin R(C)$. Gözlenen ilişki sınıfları:
  - `meslek → araç / görev aracı / ürün / hedef` (S03, S10, S13, S14, S21, S22)
  - `alet ↔ hedef nesne / malzeme` (S04, S06, S24)
  - `hayvan → besin` (S15), `taşıt → hareket ortamı` (S09), `duyu organı → kaynak` (S19), `vücut bölümü → takı` (S17), `tekil nesne → toplu kap/yuva` (S08), `bütün → karakteristik parça` (S18).
- **Çeldiriciler**:
  1. $A$'nın alanına ait başka nesneler (örn. S10'da terzi eşyaları, S19'da yiyecekler — çocuk ilişkiyi $C$ yerine $A$'ya kurarsa tuzağa düşer).
  2. $B$'nin doğrudan tekrarı (S08, S09, S21, S24).
  3. Aynı kategoriden ama $C$ ile eşleşmeyen nesneler (örn. S04 diğer el aletleri, S14 diğer taşıtlar, S15 başka hayvanların besinleri, S17 diğer takılar).
- **Zorluk etkenleri**: Doğrudan işlevsel eşleşme (polis→polis arabası, ayı→bal) → soyut/dolaylı ilişki (bütün→parça: gül→diken / ağaç→gövde; duyu→kaynak: kulak→müzik aleti); çeldiricilerin $C$'nin hedef kategorisine yakınlığı.
- **Bizdeki karşılık**: `analogy` (semantik/görsel alt tip; `verbal` ile kavramsal olarak ortak ama tamamen resimli)
- **Üreteç zorluğu**: **zor** — Algoritma basit (ilişki tablosundan 2 çift seç + aynı/üst kategoriden 3 çeldirici çek), ancak 1–3. sınıfın net tanıyacağı yüksek kaliteli ikon/SVG havuzu ve çift anlamlılığı engelleyen semantik veri kürasyonu gerekir.

# Parça 2

## Sayfa dökümü

- belge1-s08: 4 soru (S25–28) — 3 kavramsal analoji, 1 geometrik analoji
- belge1-s09: 4 soru (S29–32) — 2 kavramsal analoji, 2 geometrik/konumsal analoji
- belge1-s10: 4 soru (S33–36) — 2 kavramsal analoji, 2 geometrik analoji
- belge1-s11: 4 soru (S37–40) — 2 kavramsal analoji, 2 geometrik döndürme analojisi
- belge2-s01: 2 soru — 2 geometrik dönüşüm/özellik analojisi
- belge2-s02: 4 soru (S9–12) — 4 anlamsal farklı olanı bulma
- belge2-s03: 1 soru — 1 büyük ızgarada eksik alt-desen bulma

---

## Tür kataloğu

### 1. Geometrik / Konumsal Analoji (9 soru)
- **Yönerge**: Üst sıradaki iki kutu arasındaki dönüşümü çözüp alt sıradaki boş (`?`) kutuya gelecek şekli bul.
- **Görsel yapı**: 2×2 çerçeveli kutu (üstte `A → B`, altta `C → ?`); çokgen/yıldız, dikdörtgen/elips, ok, nokta grubu, yarı boyalı dikdörtgen veya ikon (el/top); düz dolgu veya boş çizgi (kontur), 2–3 ana renk; 4 seçenek (A–D).
- **Kural**: `B = T(A)` dönüşümü bulunup `D = T(C)` uygulanır. Gözlenen `T` operatörleri:
  - Tekli: 90°/180° döndürme veya dikey yansıtma (`s11` S37, S39; `belge2-s01` üst), çapraz köşeye öteleme (`s09` S29), dolgu açma/kapama (`belge2-s01` alt).
  - Bileşik (2 özellik): köşe/uç sayısı `+1` + renk değişimi (`s08` S27), 180° döndürme + renk değişimi (`s09` S31), 45° döndürme + renk değişimi (`s10` S35), öğe çoğaltma/desen genişletme (4→6) + renk değişimi (`s10` S33).
- **Çeldiriciler**:
  - Tekli dönüşümde: aynı şeklin yanlış açıları (45°/90°/135°/180°), kalan 3 köşe, veya `A` şeklinin kendisinin kullanılması (`belge2-s01` üst D).
  - Bileşik dönüşümde 2×2 faktöriyel matris: hiç değişmemiş, yalnızca 1. kural uygulanmış, yalnızca 2. kural uygulanmış (örn. `s09` S31, `s10` S35); veya yanlış öğe sayısı/dizilimi.
- **Zorluk etkenleri**: Tekil dönüşümden bileşik (2–3 özellikli) dönüşüme geçiş; 90°/180° yerine 45° veya yönlü (asimetrik) döndürme; tek şekilden çoklu öğe dizilimine geçiş; çeldiricilerin yalnızca ince yönelim farkı taşıması (`belge2-s01` alt).
- **Bizdeki karşılık**: `analogy` (saf döndürme örnekleri `rotation` ile örtüşür)
- **Üreteç zorluğu**: **kolay** (SVG şekil + deterministik dönüşüm zinciri ve faktöriyel çeldiricilerle tek doğru cevap kolayca garanti edilir; çoklu öğe desen genişletmesi **orta**).

### 2. Kavramsal / Resimli İlişki Analojisi (9 soru)
- **Yönerge**: Üstteki iki resim arasındaki ilişkiyi anlayıp alttaki resimle aynı ilişkiyi kuran seçeneği bul.
- **Görsel yapı**: 2×2 çerçeveli kutu (`A → B`, `C → ?`); renkli çizgi-film nesne/canlı/insan illüstrasyonları; 4 seçenek (A–D).
- **Kural**: İkili anlamsal ilişki `R(A, B)` çıkarılır, `R(C, X)` sağlayan tek `X` seçilir. Gözlenen ilişkiler: parça–bütün (`s08` S25), sporcu–ekipman (`s08` S26), canlı–yuva ve tersi yuva–canlı (`s08` S28; `s09` S30; `s11` S40), kişi–ortam (`s09` S32), canlı–besin/hammadde (`s10` S34), kaynak/kişi–ürün (`s10` S36), yetişkin–yavru (`s11` S38).
- **Çeldiriciler**: `B` görselinin birebir tekrarı (çok sık), `C` ile aynı üst kategoriden başka bir varlığa ait karşılık (ör. başka hayvanın yuvası/yavrusu/besini, başka spor topu), ilgisiz nesneler.
- **Zorluk etkenleri**: İlişki soyutluğu (somut hayvan–yuva < meslek/kişi–ortam/çıktı); ilişkinin yönünün ters çevrilmesi (`yuva → canlı`); çeldiricilerin aynı alt alana yakınlığı (tavuk civcivi vs hindi palazı vs ördek yavrusu).
- **Bizdeki karşılık**: `analogy` (`verbal` ilişki mantığının görsel formu)
- **Üreteç zorluğu**: **zor** (prosedürel SVG ile çizilemez; küratörlü illüstrasyon/ikon seti + etiketli ilişki grafiği gerektirir, veri seti kurulursa benzersiz doğru cevap garanti edilebilir).

### 3. Anlamsal Farklı Olanı Bulma (4 soru)
- **Yönerge**: Aynı satırdaki dört resimden kural/kategori dışı kalan tek resmi bul.
- **Görsel yapı**: Yatay 1×4 renkli çerçeveli kutu (A–D); gerçek dünya nesne/canlı illüstrasyonları; 4 seçenek.
- **Kural**: 3 öğe ortak bir anlamsal kategori/özellik `P` taşır, 1 öğe `¬P` taşır: deniz canlısı vs kuş (S9), okuma-yazma gereci vs kesici alet (S10), meyve yetişme/yapı özelliği (S11), uçabilen yabani kuş vs uçamayan kümes hayvanı (S12).
- **Çeldiriciler**: Doğru cevap dışındaki 3 öğe aynı üst sınıftan seçilir; zor sorularda 4 öğenin tamamı aynı geniş sınıftadır (4 kırtasiye, 4 meyve, 4 kuş), ayrım alt özellikte yapılır.
- **Zorluk etkenleri**: Üst kategori ayrımı (deniz canlısı/kuş = kolay) → aynı kategori içi alt özellik ayrımı (uçan/uçamayan kuş, kırtasiye işlevi = zor).
- **Bizdeki karşılık**: **YENİ** (anlamsal sınıflandırma / odd-one-out; geometrik şekillerle uyarlanırsa prosedürel görsel `YENİ` türü olur)
- **Üreteç zorluğu**: **zor** (resimli sürümde ikon taksonomisi gerekir ve S10–S11'deki gibi birden fazla geçerli gruplama riski tek doğru cevabı zedeler; şekil/renk/sayı/yön tabanlı SVG sürümü **kolay**).

### 4. Büyük Izgarada Eksik Alt-Desen Bulma (1 soru)
- **Yönerge**: Alttaki küçük 2×2 desenlerden hangisinin yukarıdaki büyük 6×6 desenin içinde bulunmadığını bul.
- **Görsel yapı**: Üstte 6×6 renkli ızgara (~12 renk) ve belirli hücrelerde ortalanmış beyaz geometrik semboller (3, 4, 5, 6, 8 uçlu yıldızlar); altta 3×3 düzende numaralı 9 adet 2×2 seçenek kutusu.
- **Kural**: 6×6 ızgara 9 ayrık 2×2 bloğa bölünür; 8 seçenek büyük ızgaradaki bir 2×2 alt-matrisin döndürülmemiş birebir kopyasıdır, 1 seçenek (doğru cevap) kalan bloğun 4 zemin rengini koruyup içindeki sembolü değiştirir ve/veya başka hücresine taşır.
- **Çeldiriciler**: Diğer 8 seçeneğin tamamı 6×6 ızgarada birebir mevcuttur (karışık sırayla dizilir); hedef seçenek ise renk dörtlüsü açısından büyük ızgaradaki blokla birebir aynı bırakılarak yalnızca renk taraması yapanı yanıltır.
- **Zorluk etkenleri**: Büyük ızgara boyutu (4×4 → 6×6 → 8×8), renk paleti benzerliği, sembol çeşitliliği/yoğunluğu, seçenek sayısı (4 → 9), hedef mutasyonunun inceliği (renk değişimi kolay < sembol türü/konumu değişimi zor).
- **Bizdeki karşılık**: **YENİ** (görsel tarama / alt-matris eşleştirme; görsel biçimi `matrix`e yakın ama kuralı çıkarım değil eşleştirme)
- **Üreteç zorluğu**: **kolay** (SVG ızgara + parametrik yıldız/şekil sembolleri ile tam prosedürel; üretilen mutasyonlu 2×2 bloğun 6×6 matristeki tüm örtüşen 2×2 pencerelerde geçmediği kontrol edilerek tek doğru cevap %100 garanti edilir).

# Parça 3

## Sayfa dökümü

- belge2-s04: 1 soru — 3×3 dilimli daire OR matrisi
- belge2-s05: 4 soru — periyodik şekil/figür örüntüsü (sıralama)
- belge2-s06: 2 soru — kesilmiş parça–silüet yapboz yerleştirme (6 ve 5 parça)
- belge2-s07: 2 soru — 2×2 karışık parçadan bütün bulma
- belge2-s08: 2 soru — 2×2 kesişim/dış bölge dolgu terslemeli şekil analojisi
- belge2-s09: 1 soru (4'lü eşleştirme) — kısmen örtülü/silinmiş figür eşleştirme (görsel tamamlama)
- belge2-s10: 1 soru (4'lü eşleştirme) — gölge (silüet) eşleştirme

*(Not: belge2-s05, belge2-s07 ve belge2-s08 kenarlarında kadraja kısmen giren komşu sayfalar sayılmamıştır.)*

---

## Tür kataloğu

### 1. Bölge Birleşimli (OR) Matris — 1 soru
- **Yönerge**: 3×3 tablodaki kuralı bulup soru işaretli kutuya gelecek şekli seç.
- **Görsel yapı**: 3×3 ızgara (sağ alt `?`); her hücre 4 eşit çeyrek dilime bölünmüş daire, satır başına tek dolgu rengi (mavi, turuncu, pembe); 6 seçenek (A–F).
- **Kural**: Her dilim `i ∈ {0..k-1}` için ikili bit maskesi tanımlanır. Her satır `r` için sabit renk `C[r]` atanır ve `mask[r][2] = mask[r][0] | mask[r][1]` (satır içi küme birleşimi / bitwise OR).
- **Çeldiriciler**: Doğru satır renginde: sol hücrenin aynısı, tamamı boş (AND/kesişim tuzağı), çapraz 2 dilim, 1 dilim eksik (3/4 dolu) iki farklı yönelim.
- **Zorluk etkenleri**: Dilim sayısı (4→6→8), çakışan dilimlerin bulunması (OR vs XOR ayrımı), hem satır hem sütun kuralının eklenmesi, renk dönüşümü.
- **Bizdeki karşılık**: `matrix`
- **Üreteç zorluğu**: **Kolay** — SVG pasta dilimi/hücre bitmask'i ile tek doğru cevap ve benzersiz çeldirici kümesi deterministik garanti edilir.

### 2. Periyodik Figür Örüntüsü — 4 soru
- **Yönerge**: Yatay sıradaki kuralı takip ederek soru işaretli kutuya gelecek şekli bul.
- **Görsel yapı**: 7 hücrelik yatay şerit (6 dolu + 1 `?`), her kutuda ikon/figür (hayvan, bitki veya aynı hayvanın renk/kuyruk varyantı); 3 seçenek (A–C).
- **Kural**: Eleman kümesi `E = {e0, e1, ...}` ve blok/periyot şablonu `P` (ör. `ABC`, `AABBCC`, `AAABBB`) seçilir; `hücre[i] = P[i mod len(P)]`, cevap `P[6 mod len(P)]`.
- **Çeldiriciler**: Dizide geçen diğer 2 eleman; bir soruda dizi dışı tamamen farklı bir figür + yakın varyant.
- **Zorluk etkenleri**: Periyot uzunluğu ve blok yapısı (`AB` → `ABC` → `AABBCC` / `AAABBB`), elemanların görsel benzerliği (farklı türler yerine aynı figürde yalnızca göğüs tonu ve kuyruk rengi değişimi).
- **Bizdeki karşılık**: `pattern`
- **Üreteç zorluğu**: **Kolay** — parametrik SVG şekil/ikon + özellik varyasyonu (renk, iç desen, ek parça) ile tekil periyot kuralı kolayca garanti edilir.

### 3. Kesişim / Dolgu Terslemeli 2×2 Analoji — 2 soru
- **Yönerge**: Üstteki iki şekil arasındaki ilişkiyi alttaki şekle uygulayıp boş kutuya geleni bul.
- **Görsel yapı**: 2×2 renkli çerçeveli kutu (sağ alt boş); kesişen iki özdeş çokgen (eşkenar dörtgen, dikdörtgen, altıgen, beşgen) ve tek dolgu rengi; 4 seçenek (A–D).
- **Kural**: İki kesişen çokgen `P1, P2` üç bölge üretir: simetrik fark `D = P1 Δ P2` ve kesişim `K = P1 ∩ P2`. Dönüşüm `T`: `(boyalı=D, boş=K) → (boyalı=K, boş=D)` (figür-zemin / `XOR ↔ AND` terslemesi). Renk ve taban çokgen satır boyunca sabit kalır (`A:B :: C:?`).
- **Çeldiriciler**: Özellik çaprazlama matrisi — (üst şekil + alt renk + dönüşmüş), (üst şekil + alt renk + dönüşmemiş), (alt şekil + üst renk + dönüşmemiş).
- **Zorluk etkenleri**: Çokgen karmaşıklığı ve eğik yerleşim (simetrik dikdörtgen → dönük beşgen), kesişim bölgesi sayısı (2 yerine 3 şekil), ek dönüşüm (tersleme + döndürme/renk değişimi).
- **Bizdeki karşılık**: `analogy`
- **Üreteç zorluğu**: **Kolay** — SVG `clipPath` / boolean path (`evenodd` ve kesişim maskesi) ile tam parametrik üretilir, çeldiriciler sistematik öznitelik hatasıyla garantilenir.

### 4. 2×2 Karışık Parçadan Bütün Bulma — 2 soru
- **Yönerge**: 4 kutuda karışık verilen parçalar birleştiğinde hangi şekil/rakam oluşur?
- **Görsel yapı**: 2×2 ızgarada 4 ayrı kare kutu (bir bütünden 2×2 kesilmiş, konumu karıştırılmış çeyrekler); 4 seçenek (A–D).
- **Kural**: Hedef görsel `G` bounding box'ı 2×2 eşit çeyreğe (`Q0..Q3`) bölünür; döndürme olmadan rastgele permütasyon `π` ile 4 kutuya yerleştirilir (`π ≠ id`). Doğru seçenek tam `G`'dir.
- **Çeldiriciler**: Aynı stil ve renk paletinde farklı rakamlar (1, 2, 3, 4) veya aynı türden birkaç özelliği (göz/bacak sayısı, kulak/kuyruk biçimi, renk tonu) farklı alternatif figürler.
- **Zorluk etkenleri**: Izgara boyutu (2×2 → 3×3), parçaların döndürülmesi (`90°/180°/270°`), çeldiricilerin yalnızca 1–2 küçük detayda ayrışması, soyut desenli hedefler.
- **Bizdeki karşılık**: **YENİ** (parça-bütün sentezi)
- **Üreteç zorluğu**: **Orta** — bileşik parametrik SVG figür/rakam üretip `viewBox` kırpmasıyla 4 çeyrek almak kolay; zor kısım en az bir çeyreğin her çeldiriciyle kesin çelişmesini (tek doğru cevap) garanti etmek.

### 5. Kesilmiş Poligon Parça–Silüet Yapboz — 2 soru
- **Yönerge**: Parçalanmış resmin numaralı parçalarının silüetteki hangi bölgeye yerleşeceğini bul.
- **Görsel yapı**: Solda `1..N` (5–6) numaralı renkli kesilmiş parçalar (dağınık); sağda aynı şeklin beyaz kesim çizgileriyle `N` bölgeye ayrılmış siyah silüeti ve her bölgeye bağlı cevap baloncuğu; çoklu 1-1 eşleştirme (seçenek yok).
- **Kural**: Ana şekil `S`, bir dizi düz kesim doğrusuyla `N` ayrık alt-poligona `{p1..pN}` bölünür. Hedef tarafta her `pi`'nin siyah silüeti birleşik konumda (arada boşluk çizgisiyle), kaynak tarafta renkli `pi`'ler döndürülmeden dağınık konumda verilir; her bölge kontur geometrisi ve kesim açısıyla tekil eşleşir.
- **Çeldiriciler**: Eşleştirme havuzundaki diğer parçalar (özellikle benzer boyutlu veya benzer kesim açılı köşe parçaları).
- **Zorluk etkenleri**: Parça sayısı (`4 → 6 → 8`), çapraz/düzensiz kesim açıları, parçalara döndürme eklenmesi, çoktan seçmeli uyarlamada tek bir parçayı ya da tek bir boşluğu sorma.
- **Bizdeki karşılık**: **YENİ** (silüet yapboz / parça yerleştirme)
- **Üreteç zorluğu**: **Orta–Zor** — SVG `clipPath` poligon bölmesi kolay, ancak her alt-bölgenin kontur silüetinin eşleşmede benzersiz (eş/simetrik iki parça üretmeyen) olmasını doğrulamak gerekir.

### 6. Kısmen Örtülü Figür Eşleştirme (Görsel Tamamlama) — 1 soru (4'lü eşleştirme)
- **Yönerge**: Üzeri kısmen silinmiş resimleri sağdaki tam halleriyle eşleştir.
- **Görsel yapı**: Solda `1–4` numaralı kısmen beyaz maskeyle örtülmüş figürler, sağda `A–D` tam figürler; aynı şablondan türetilmiş 4 yakın varyant; 4'lü 1-1 eşleştirme.
- **Kural**: Çok öznitelikli bir taban şablonundan (ör. `göz ∈ {açık, kapalı, kırpan}`, `karın ∈ {düz, pullu, gri}`, `kanat ∈ {açık, koyu}`) benzersiz `N` figür üretilir. Her figüre, ayırt edici öznitelik kombinasyonunu tekil bırakan bir oklüzyon maskesi `M` uygulanır (`görünür_özellik(fi, Mi)` yalnızca `fi` ile tutarlı olmalıdır).
- **Çeldiriciler**: Özniteliklerin bir kısmını paylaşan yakın benzerler (ör. karın deseni aynı ama göz farklı, ya da göz aynı ama karın farklı — tek özelliğe bakınca çeldirir).
- **Zorluk etkenleri**: Örtme oranı (%30 → %60), paylaşılan özellik sayısı (karar için 2+ farklı bölgedeki ipucunu birleştirme gereği), varyant sayısı (`4 → 6`).
- **Bizdeki karşılık**: **YENİ** (görsel tamamlama / visual closure)
- **Üreteç zorluğu**: **Orta** — parametrik bileşenli SVG figür (göz, gövde deseni, kulak/kanat vb.) + maske bölge çakışma kontrolü ile her maskeli figürün tek bir adayla eşleşmesi algoritmik olarak doğrulanabilir.

### 7. Gölge (Silüet) Eşleştirme — 1 soru (4'lü eşleştirme)
- **Yönerge**: Her gölgeyi ait olduğu renkli resimle eşleştir.
- **Görsel yapı**: Solda `1–4` siyah silüet, sağda `A–D` renkli figür (aynı kategoriden 4 araç); 4'lü 1-1 eşleştirme.
- **Kural**: Her figür `fi` için `gölge(fi) = fill(#222)` (tüm iç detay ve renkler silinir, yalnızca dış kontur korunur) ve permütasyon `π` ile karıştırılır.
- **Çeldiriciler**: Aynı kategoriden benzer genel dış hatlı nesneler (ör. traktör vs buldozer — tekerlek yapısı yakın, kepçe/egzoz çıkıntısı ayırt edici).
- **Zorluk etkenleri**: Konturların birbirine yakınlığı (ince çıkıntı farkları), silüete yatay ayna veya döndürme eklenmesi, çoktan seçmelide 1 hedef + 3 küçük kontur değişimli çeldirici (ör. eksik kulak/farklı anten).
- **Bizdeki karşılık**: **YENİ** (gölge/silüet tanıma; ayna/döndürme eklenirse `mirror`/`rotation` ile birleşebilir)
- **Üreteç zorluğu**: **Kolay** — birleşik SVG şekil/robot/araç şablonunu tek renk dolgulu silüete çevirmek doğrudan; benzersiz dış kontur (farklı aksesuar/çıkıntı) garantisi kolayca sağlanır.

# Parça 4

## Sayfa dökümü
- belge2-s11.jpg: 2 soru — kavramsal görsel analoji (ilişkilendirme)
- belge2-s12.jpg: 2 soru — dikey eksen yansıması (ayna simetrisi)
- belge2-s13.jpg: 1 soru — 3×3 çift kurallı matris
- belge2-s14.jpg: 2 soru — izometrik birim küp sayma
- belge2-s15.jpg: 2 soru — ızgarada kareye tamamlama (parça-bütün)
- belge2-s16.jpg: 3 soru — şekil dizisi (1 sıralı parça eksiltme, 2 adet 90° döndürme)
- belge2-s17.jpg: 3 soru — gizli şifre / şekil-zemin ayrımı

*(Not: Komut çalıştırma yasağı nedeniyle klasör `belgeN-sXX.jpg` kalıbıyla taranarak `belge2-s11`–`belge2-s17` arasındaki 7 sayfa incelenmiştir.)*

---

## Tür kataloğu

### 1. Kavramsal görsel analoji (2 soru)
- **Yönerge**: Üstteki iki resim arasındaki ilişkiyi bul, alttaki resme aynı ilişkiyle uyan resmi seç.
- **Görsel yapı**: 2×2 eşleme kutusu (`A → B`, `C → ?`), illüstratif nesne/canlı/insan görselleri; 4 seçenek (A–D).
- **Kural**: İki eksenli semantik eşleme `f(A)=B ⇒ ?=f(C)` (ör. zaman→özdeş hayvan: gündüz→horoz, gece→yarasa; yaş/cinsiyet matrisi: yaşlı+E→çocuk+E, yaşlı+K→çocuk+K).
- **Çeldiriciler**: Aynı üst kategoriden ama ilişkiyi bozan öğeler (diğer hayvanlar; ya da iki eksenden birinin yanlış olduğu kişi — yanlış cinsiyet / yanlış yaş).
- **Zorluk etkenleri**: İlişkinin soyutluğu (somut yaş/cinsiyet → kültürel/ekolojik çağrışım), çeldiricilerin anlamsal yakınlığı (horoza yakın kuş/civciv).
- **Bizdeki karşılık**: `analogy`
- **Üreteç zorluğu**: **zor** — Prosedürel SVG yerine küratörlü ikon/çizim havuzu ve anlamsal ilişki etiketleri gerektirir; yaş grubuna uygun tek yorumlu ilişki kurmak içerik ağırlıklıdır.

### 2. Dikey eksen yansıması (2 soru)
- **Yönerge**: Sağdaki büyük şeklin aynadaki görüntüsünü (yatay yansımasını) bul.
- **Görsel yapı**: Sağda tek büyük bileşik geometrik şekil (üst üste renkli asimetrik parçalar veya 1-2-3 dizilimli 6 adet iki renkli kare karo piramidi); solda 4 seçenek (A–D).
- **Kural**: Tüm şekle dikey ayna eksenine göre yatay yansıma uygulanır: `(x, y) ↦ (W - x, y)`. Piramit varyantında hem satır içi karo sırası terslenir hem de her karonun iç bölünmesi (dikey bölünme renkleri ve köşegen yönü `/` ↔ `\`) yansıtılır; yatay bölünmüş karoların üst/alt rengi korunur.
- **Çeldiriciler**: Kısmi yansıma hataları — alt/üst parçalardan yalnızca birinin yansıtılması, bir karonun iç renginin/köşegeninin yansıtılmadan bırakılması veya yatay eksende ekstra ters çevirme.
- **Zorluk etkenleri**: Bağımsız asimetrik alt parça sayısı, karonun iç bölünme türleri (yatay/dikey/köşegen karışımı), renk çiftlerinin benzerliği.
- **Bizdeki karşılık**: `mirror`
- **Üreteç zorluğu**: **kolay** — SVG grubuna `scale(-1, 1)` uygulamak kesin doğru cevabı verir; 1–2 alt parçanın dönüşümünü kasten bozarak benzersiz çeldiriciler üretilebilir.

### 3. 3×3 çift kurallı matris (1 soru)
- **Yönerge**: 3×3 tablodaki kuralı bulup soru işareti yerine gelecek kareyi seç.
- **Görsel yapı**: 3×3 ızgara, her hücrede bir köşeye kümelenmiş kırmızı noktalar; 6 seçenek (A–F).
- **Kural**: Satır boyunca (soldan sağa) ve sütun boyunca (yukarıdan aşağıya) iki bağımsız kural işler:
  1. `sayı(r, c) = 1 + r + c` (0-tabanlı, yani `(2,2)` için `5`).
  2. `köşe(r, c) = (r + c) mod 4` (saat yönünde: sağ-üst → sağ-alt → sol-alt → sol-üst → sağ-üst).
- **Çeldiriciler**: Doğru sayı + yanlış köşe, doğru köşe + yanlış sayı, tablodaki mevcut hücrelerin tekrarı veya farklı sayı/köşe kombinasyonları.
- **Zorluk etkenleri**: Eşzamanlı kural sayısı (1→2→3), seçenek sayısı (4→6), köşe içi nokta diziliminin düzensizliği.
- **Bizdeki karşılık**: `matrix`
- **Üreteç zorluğu**: **kolay** — `(sayı, köşe)` ikilileri cebirsel olarak deterministiktir; nokta yerleşim şablonları sabit tutulup 6 farklı `(sayı, köşe)` çifti seçilerek tek doğru cevap garanti edilir.

### 4. İzometrik birim küp sayma (2 soru)
- **Yönerge**: Sağdaki yapının toplam kaç birim küpten oluştuğunu bul.
- **Görsel yapı**: Beyaz/gri gölgeli izometrik 3B küp yığını (dolu dikdörtgen prizma `2×2×3` veya basamaklı/L-tabanlı çok katlı yapı); solda 4 sayısal seçenek (A–D).
- **Kural**: Yerçekimi/destek varsayımıyla (havada asılı küp yok, arka-alt destekler dolu) her taban kolonunun yüksekliği `h[r][c]` toplanır: `Toplam = Σ h[r][c]`.
- **Çeldiriciler**: Doğru sayıya bitişik ardışık tam sayılar (`N-1, N+1, N+2`; gizli küpleri saymama veya ±1 sayma hatasını hedefler).
- **Zorluk etkenleri**: Gizli (arkada/altta kalan) küp sayısı, taban geometrisinin düzensizliği (prizma → basamaklı/girintili yapı), toplam küp adedi.
- **Bizdeki karşılık**: `YENİ`
- **Üreteç zorluğu**: **orta** — 2B yükseklik matrisi `h[r][c]` izometrik SVG olarak arkadan öne (ressam algoritması) çizilir; ancak arka kolonlarda gizli boşluk belirsizliği doğmaması için monoton düşen yükseklik veya tamamen görünür taban kısıtı zorunlu tutulmalıdır.

### 5. Izgarada kareye tamamlama / parça-bütün (2 soru)
- **Yönerge**: Sağdaki eksik kareli şekli tam bir kareye tamamlayan parçayı bul.
- **Görsel yapı**: Sağda `8×8` birim karelik tek renkli ızgara (içinde boşaltılmış bölge ve/veya boşluğun içinde kalmış adacıklar); solda 4 adet birim kareli parça seçeneği (A–D).
- **Kural**: `N×N` ikili matriste (`1`=dolu, `0`=boş) doğru cevap, döndürmesiz olarak `1 - M` tümleyeninin (tüm boş hücrelerin) sınırlayıcı kutusudur (`boundingBox(zeros(M))`).
- **Çeldiriciler**: Doğru tümleyen üzerinde 1–2 birim karelik yerel mutasyonlar (bir kolun/çıkıntının uzunluğunu ±1 değiştirme, gövde genişliğini ±1 daraltma, iç boşluk/adacık şeklini 1 kare kaydırma).
- **Zorluk etkenleri**: Izgara boyutu (`5×5` → `8×8`), boşluğun dallanma karmaşıklığı, boşluk içinde kalan dolu adacık (iç delik) varlığı, çeldiricilerin yalnızca 1 kare farkla ayrılması.
- **Bizdeki karşılık**: `YENİ`
- **Üreteç zorluğu**: **kolay** — İkili matris tümleyeni SVG ızgara olarak birebir çizilir; 1–2 hücrelik mutasyonların izomorfik (öteleme eşdeğeri) olmadığı kontrol edilerek tek doğru cevap kolayca garanti edilir.

### 6. Şekil dizisi — 90° döndürme (2 soru)
- **Yönerge**: Sırayla değişen şekillerde soru işareti yerine hangisi gelmelidir?
- **Görsel yapı**: 4 dolu kare + `?` içeren yatay şerit; içinde asimetrik basamaklı ok veya köşegenle 4 renkli üçgene bölünmüş kare; 4 seçenek (A–D).
- **Kural**: `F[i] = Rotate(F[0], i · 90° CW)` (periyot `4`, dolayısıyla `F[4] = F[0]`).
- **Çeldiriciler**: Dizideki diğer açılar (`90°, 180°, 270°`), renk yer değişimi/yansıma veya yapısal bozma (çift uçlu ok). *(Not: `s16 #3`'te basılı kitap hatası olarak A ve C seçenekleri özdeştir; üreteçte benzersizlik kontrolü gerekir.)*
- **Zorluk etkenleri**: Dönüş açısı (`90°` → `45°`), şeklin görsel simetriye yakınlığı, eşzamanlı renk/parça değişimi eklenmesi.
- **Bizdeki karşılık**: `pattern` (veya `rotation`)
- **Üreteç zorluğu**: **kolay** — Asimetrik temel şekil veya 4-elemanlı renk dizisi döngüsel kaydırılarak SVG üretilir; tüm seçeneklerin benzersizliği doğrudan denetlenir.

### 7. Şekil dizisi — sıralı parça eksiltme (1 soru)
- **Yönerge**: Her adımda bir parçası eksilen şeklin sıradaki hâlini bul.
- **Görsel yapı**: 4 dolu kare + `?` içeren yatay şerit; her karede 4 satır × 2 üçgenden oluşan iki renkli (kırmızı/mavi) dikey mozaik şerit; 4 seçenek (A–D).
- **Kural**: Sabit alt-parça kümesi `P = [p_1, p_2, ..., p_k]` içinden `i.` adımda belirlenmiş bir sırayla (burada sol kenardaki üçgenler yukarıdan aşağıya) `i` adet parça gizlenir: `F[i] = P \ {p_1, ..., p_i}`.
- **Çeldiriciler**: Bir önceki adımın tekrarı (`i-1`), fazla parça eksiltilmiş hâl (`i+1`), doğru geometride renklerin terslenmesi.
- **Zorluk etkenleri**: Toplam parça sayısı, eksiltme sırası (tek yönde → zig-zag/karışık), her adımda eksilen parça sayısı (`1` → `2`).
- **Bizdeki karşılık**: `pattern`
- **Üreteç zorluğu**: **kolay** — Sabit SVG bileşen listesinin görünürlük maskesi her adımda 1 öğe kapatılarak deterministik üretilir.

### 8. Gizli şifre / şekil-zemin ayrımı (3 soru)
- **Yönerge**: Renkli çizgi ve desenlerin arasına gizlenmiş harf-rakam şifresini bul.
- **Görsel yapı**: Üst üste binen renkli dalgalı şeritler, yarı saydam lekeler ve taramalar arasına gizlenmiş 5 karakterli büyük harf + rakam dizgesi; altta 4 metin seçeneği (A–D).
- **Kural**: Hedef dizge `S` (uzunluk `L=5`, alfasayısal) görsel gürültü katmanları arasından soldan sağa sırayla okunur ve seçeneklerle birebir eşleştirilir.
- **Çeldiriciler**: Hedef dizgeden yalnızca 1 karakterin görsel olarak benzeşen başka bir karakterle değiştirilmesi (`E↔D`, `6↔G`, `D↔B`, `3↔8`, `P↔B`, `Z↔N`, `Y↔V`, `B↔8`, `9↔6`).
- **Zorluk etkenleri**: Gürültü katmanı yoğunluğu/opaklığı, karakterlerin üst üste binme ve font/eğim çeşitliliği, dizge uzunluğu ve karıştırılabilir karakter çiftlerinin sayısı.
- **Bizdeki karşılık**: `YENİ`
- **Üreteç zorluğu**: **orta** — SVG metin/path katmanları üzerine yarı saydam bezier şeritler ve lekeler çizmek kolaydır; ancak gürültünün kritik karakter ayırt edicilerini (ör. `B` vs `8`, `6` vs `G`) tamamen kapatmayıp tek doğru okuma bırakacak şekilde parametre kalibrasyonu gerektirir.

