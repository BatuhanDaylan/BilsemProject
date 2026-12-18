// TASLAK: Batuhan gözden geçirecek (soru türleri onun alanı).
import type { Skill } from './types';

export type TopicInfo = {
  rule: string;
  description: string;
};

export const TOPIC_INFO: Record<Skill, TopicInfo> = {
  pattern: {
    rule: 'Sıradaki şekli bul',
    description: 'Şekillerin hangi sırayla dizildiğine bak. Eksik yere gelecek şekli seç.',
  },
  matrix: {
    rule: 'Tablodaki eksik şekli bul',
    description: '3×3 tablodaki satır ve sütunların kuralını çöz. Boş kutuya uyan şekli seç.',
  },
  number: {
    rule: 'Sıradaki sayıyı bul',
    description: 'Sayıların kaçar kaçar arttığına ya da azaldığına bak. Soru işaretine gelecek sayıyı seç.',
  },
  memory: {
    rule: 'Boyalı kutuları hatırla',
    description: 'Ekranda kısa süre görünen boyalı kutuları aklında tut. Sonra aynı desenli kutuyu seç.',
  },
  mirror: {
    rule: 'Aynadaki görüntüyü bul',
    description: 'Şeklin sağındaki aynaya baktığını hayal et. Ters yansıyan doğru görüntüyü seç.',
  },
  rotation: {
    rule: 'Döndürülmüş şekli bul',
    description: 'Şekli aklında çevir ama ters çevirme. Seçeneklerden doğru dönmüş hâlini bul.',
  },
  analogy: {
    rule: 'Aynı değişikliği uygula',
    description: 'İlk iki şeklin nasıl değiştiğine bak. Aynı kuralı üçüncü şekle uygulayıp cevabı seç.',
  },
  cipher: {
    rule: 'Anahtarla şifreyi çöz',
    description: 'Yukarıdaki anahtardan her şeklin sayısına bak. Verilen şifrenin karşılığını seç.',
  },
  subgrid: {
    rule: 'Büyük resimde olmayanı bul',
    description: 'Küçük kare parçaları büyük tabloda tek tek ara. Tabloda hiç bulunmayan parçayı seç.',
  },
  complete: {
    rule: 'Eksik parçayla kareyi tamamla',
    description: 'Şekildeki boşluğun biçimine dikkatlice bak. Oraya tam oturup kare yapan parçayı seç.',
  },
  odd: {
    rule: 'Diğerlerinden farklı olanı bul',
    description: 'Tüm seçenekleri dikkatlice karşılaştır. Ortak kurala uymayan tek seçeneği bul.',
  },
  shadow: {
    rule: 'Gölgeye uyan şekli bul',
    description: 'Siyah gölgenin kenarlarına ve çıkıntılarına bak. Bu gölgeye uyan resmi seç.',
  },
  assemble: {
    rule: 'Parçaları birleştirip şekli bul',
    description: 'Küçük renkli parçaları kafanda yan yana getir. Birleşince ortaya çıkacak şekli seç.',
  },
  cubes: {
    rule: 'Yapıdaki tüm küpleri say',
    description: 'Üst üste duran küpleri sütun sütun say. Altta saklanan küpleri de unutma!',
  },
  relation: {
    rule: 'Resimler arasındaki bağı bul',
    description: 'Resimlerin birbiriyle bağlantısına ya da oluş sırasına bak. En uygun resmi seç.',
  },
  balance: {
    rule: 'Teraziyi dengeleyen şekli bul',
    description: 'Dengedeki terazilerden hangi şeklin kaç şekle eşit olduğunu bul. Son teraziyi dengele.',
  },
  fold: {
    rule: 'Kağıt açılınca ne olur bul',
    description: 'Katlanan ve delinen kağıdı aklında geri aç. Deliklerin nerede çıkacağını bul.',
  },
  closure: {
    rule: 'Örtünün altındaki resmi bul',
    description: 'Resmin açıkta kalan kısımlarına dikkatlice bak. Örtünün altında saklanan tam resmi seç.',
  },
  puzzle: {
    rule: 'İşaretli yere uyan parçayı bul',
    description: 'İşaretli boşluğun kenarlarına ve köşelerine bak. Oraya tam uyan yapboz parçasını seç.',
  },
  hidden: {
    rule: 'Resimdeki gizli şifreyi oku',
    description: 'Çizgi ve lekelerin arkasında saklanan harf ve rakamları dikkatlice oku. Doğru şifreyi seç.',
  },
  count: {
    rule: 'İstenen şekilleri tek tek say',
    description: 'Resimdeki tüm kareleri ya da üçgenleri say. Küçüklerin birleşip yaptığı büyükleri de unutma!',
  },
  topview: {
    rule: 'Yapının görünüşünü bul',
    description: 'Küp yapısına yukarıdan ya da yandan baktığını hayal et. Görünen şekli seçeneklerden bul.',
  },
  span: {
    rule: 'Kutuların yanma sırasını hatırla',
    description: 'Kutuların hangi sırayla yandığını aklında tut. Doğru sırayı gösteren tabloyu seç.',
  },
  difference: {
    rule: 'İki resim arasındaki farkları say',
    description: 'Yan yana duran iki resmi kutu kutu karşılaştır. Değişen tüm yerleri sayıp doğru sayıyı seç.',
  },
  constancy: {
    rule: 'Boyutu değişmiş aynı şekli bul',
    description: 'Şeklin büyümüş, küçülmüş ya da dönmüş hâlini ara. Ters çevrilmemiş olan aynı şekli seç.',
  },
  negative: {
    rule: 'Ters boyanmış şekli bul',
    description: 'Boyalı kutular boşalsın, boş kutular boyansın. Ortaya çıkan yeni deseni seç.',
  },
  cubenet: {
    rule: 'Açık şekli küp gibi katla',
    description: 'Açık kareleri aklında katlayıp küp yap. Küp olan şekli ya da karşı yüze gelen sembolü seç.',
  },
  path: {
    rule: 'Okları takip edip hedefi bul',
    description: 'Başlangıç kutusundan ok yönlerinde adım adım ilerle. En son vardığın kutuyu seç.',
  },
  verbal: {
    rule: 'İpuçlarını okuyup cevabı bul',
    description: 'Verilen cümleleri dikkatlice oku. İpuçlarını birleştirip doğru seçeneği işaretle.',
  },
};
