import type { Skill } from './types';

/**
 * Üçüncü etiket düzeyi: konu (categories.ts) › alt başlık (Skill) › tip. Her prosedürel üreteç ürettiği sorunun
 * tipini `Question.variant` ile işaretler; kimlikler kısa ve kalıcıdır (DB `answers.variant`'a yazılır: değiştirme,
 * yalnızca ekle). Etiketler veli raporu ve çalışma ekranı için Türkçe.
 */
const GENERATED_VARIANTS: Record<Skill, Record<string, string>> = {
  pattern: {
    cycle: 'Tekrarlayan sıra',
    block: 'Gruplu tekrar',
    'shape-color': 'Şekil ve renk',
    rotate: 'Dönen şekil',
    'part-removal': 'Parça eksiltme',
  },
  matrix: {
    'row-col': 'Satır ve sütun',
    latin: 'Her satırda bir kez',
    overlap: 'Üst üste binme',
    xor: 'Çakışanı silme',
    slice: 'Dilim birleştirme',
    dots: 'Nokta ve konum',
  },
  number: {
    add: 'Sabit artış',
    sub: 'Sabit azalış',
    alternating: 'Dönüşümlü adım',
    double: 'İki katına çıkma',
    'growing-step': 'Artan fark',
    fibonacci: 'İki sayının toplamı',
  },
  memory: {
    'grid-recall': 'Kutu ezberleme',
  },
  mirror: {
    grid: 'Kareli şekil',
    compound: 'Katmanlı şekil',
  },
  rotation: {
    'grid-rotate': 'Şekil döndürme',
  },
  analogy: {
    color: 'Renk değişimi',
    shape: 'Şekil değişimi',
    'color-swap': 'İç-dış renk takası',
    rotate: 'Dönme değişimi',
    overlap: 'Kesişim değişimi',
    compound: 'Çift değişim',
  },
  cipher: {
    forward: 'Şekilden sayıya',
    'ignore-color': 'Rengi yok sayma',
    reverse: 'Sayıdan şekle',
    'match-color': 'Şekil ve renk eşleme',
  },
  subgrid: {
    'color-only': 'Renkli desen',
    symbol: 'Sembollü desen',
  },
  complete: {
    'missing-piece': 'Eksik parça',
  },
  odd: {
    emoji: 'Kavram grubu',
    color: 'Farklı renk',
    shape: 'Farklı şekil',
    dots: 'Nokta sayısı',
    mirror: 'Ayna görüntüsü',
    'sides-dots': 'Kenar-nokta uyumu',
    'inner-shape': 'İç-dış şekil uyumu',
  },
  shadow: {
    direct: 'Doğrudan gölge',
    mirrored: 'Ters gölge',
  },
  assemble: {
    fixed: 'Düz birleştirme',
    rotated: 'Dönmüş parçalar',
  },
  cubes: {
    'stack-count': 'Küp sayma',
  },
  relation: {
    analogy: 'Kavram eşleştirme',
    'reverse-analogy': 'Ters eşleştirme',
    sequence: 'Olay sıralama',
  },
  balance: {
    'single-scale': 'Tek terazi',
    'double-scale': 'Çift terazi',
  },
  fold: {
    'single-fold': 'Tek katlama',
    'double-fold': 'Çift katlama',
    'diagonal-fold': 'Çapraz katlama',
  },
  closure: {
    'masked-figure': 'Örtülü figür',
  },
  puzzle: {
    'rect-cut': 'Düz kesim',
    'angled-cut': 'Eğik kesim',
  },
  hidden: {
    digits: 'Yalnızca rakam',
    mixed: 'Harf ve rakam',
  },
  count: {
    square: 'Kare sayma',
    triangle: 'Üçgen sayma',
  },
  topview: {
    top: 'Üstten görünüş',
    side: 'Yandan görünüş',
  },
  span: {
    'order-recall': 'Sıralı konum',
  },
  difference: {
    'count-diff': 'Fark sayma',
  },
  constancy: {
    scale: 'Yalnızca ölçek',
    'scale-rotate': 'Ölçek ve dönme',
  },
  negative: {
    'invert-grid': 'Renk tersleme',
  },
  cubenet: {
    'valid-net': 'Küp olan açınım',
    opposite: 'Karşı yüz',
  },
  path: {
    arrows: 'Ok takibi',
    repeat: 'Tekrarlı kod',
  },
  verbal: { genel: 'Sözel soru' },
};

/**
 * Yalnızca hazır görselli sorularda (src/core/ready.ts) bulunan tipler: üreteç henüz üretemiyor. Üretece bir tip
 * kazandırılınca buradan GENERATED_VARIANTS'a taşınır (variantTargeting.test üretecin hepsine ulaştığını denetler).
 */
export const READY_ONLY_VARIANTS: Partial<Record<Skill, Record<string, string>>> = {
  pattern: { 'count-step': 'Sayısı değişen şekil' },
  number: {
    'two-op': 'İki işlemli kural',
    interleaved: 'İç içe iki dizi',
    'table-rule': 'Tablo kuralı',
    'number-machine': 'Sayı makinesi',
    'shape-number': 'Şekil ve sayı ilişkisi',
  },
  matrix: { 'rotate-step': 'Adım adım dönen şekil', 'count-step': 'Artan parça sayısı' },
  analogy: { count: 'Sayı değişimi', fill: 'Dolu-boş değişimi' },
  odd: { direction: 'Farklı yön', fill: 'Farklı doluluk', 'pair-rule': 'Kuralı farklı ikili' },
  relation: { 'figure-pair': 'Şekil ikilisi ilişkisi' },
  balance: { equation: 'Birim eşitliği' },
  memory: {
    'sequence-recall': 'Sıralı görsel',
    'missing-item': 'Eksik görsel',
    'pair-recall': 'Eşli görsel',
    recognize: 'Görseli tanıma',
  },
  cipher: { table: 'Tablo şifresi' },
  span: {
    'marked-cells': 'İşaretli kutular',
    'shape-places': 'Şekillerin yerleri',
    'single-place': 'Tek konum',
    'lost-place': 'Kaybolan konum',
  },
  path: { 'route-arrows': 'Yolun okları', 'reverse-route': 'Ters yol', turns: 'Yön değiştirme' },
  complete: { 'jigsaw-square': 'Kesik kare', patterned: 'Desenli kare', 'two-pieces': 'İki parçalı kare' },
  assemble: { 'scrambled-picture': 'Karışık resim', 'which-pieces': 'Hangi parçalar' },
  closure: { 'missing-part': 'Eksik bölüm', wallpaper: 'Duvar kâğıdı' },
  puzzle: { jigsaw: 'Düz yapboz', 'picture-jigsaw': 'Resimli yapboz', 'piece-place': 'Parçanın yeri' },
  shadow: { 'whose-shadow': 'Gölge kimin', group: 'Grup gölgesi', stacked: 'Üst üste şekiller' },
  subgrid: { 'count-sequence': 'Diziyi sayma', 'same-sequence': 'Aynı dizi' },
  hidden: {
    'paint-letter': 'Boyayınca çıkan harf',
    'letter-filter': 'Harf eleme',
    'picture-key': 'Resimli şifre',
    'arrow-walk': 'Ok şifresi',
  },
  count: { 'picture-shapes': 'Resimdeki şekiller', objects: 'Nesne sayma' },
  difference: { identical: 'Tıpatıp aynısı', 'where-changed': 'Değişen yer', 'odd-ornament': 'Farklı süsleme' },
  constancy: { embedded: 'Gizlenmiş şekil' },
  negative: { cutout: 'Kesilen parça', 'invert-half': 'Ters renkli yarım' },
  rotation: {
    object: 'Nesne döndürme',
    'odd-mirror': 'Ayna olanı bulma',
    'mirror-letter': 'Ters harf',
    tray: 'Yuvarlak masa',
    wheel: 'Dönme dolap ve ibre',
    'cube-block': 'Küp yapı döndürme',
    'same-turn': 'Aynı şekilde çevirme',
    'rotate-sequence': 'Dönme dizisi',
  },
  mirror: {
    diagonal: 'Çapraz ayna',
    double: 'Çift ayna',
    clock: 'Aynadaki saat',
    object: 'Nesnenin aynası',
    text: 'Aynadaki yazı ve sayı',
    water: 'Sudaki yansıma',
    symmetric: 'Simetri',
  },
  cubes: {
    'color-count': 'Renkli küp sayma',
    'hidden-cubes': 'Görünmeyen küpler',
    compare: 'Yapıları karşılaştırma',
    'fill-box': 'Kutuyu doldurma',
    neighbors: 'Komşu küpler',
  },
  fold: { holes: 'Delik açma', 'edge-cut': 'Kenar kesme', transparent: 'Saydam kâğıt' },
  topview: {
    'objects-top': 'Cisimleri tepeden',
    map: 'Kuşbakışı harita',
    'plan-to-model': 'Plandan yapı',
    'height-map': 'Yükseklik haritası',
  },
  cubenet: { 'net-to-cube': 'Açınımdan küpe', rolling: 'Yuvarlanan küp' },
};

/** Bütün tip etiketleri: üretecin tipleri + yalnız hazır sorularda olanlar. */
export const VARIANTS: Record<Skill, Record<string, string>> = Object.fromEntries(
  Object.entries(GENERATED_VARIANTS).map(([skill, vs]) => [
    skill,
    { ...vs, ...(READY_ONLY_VARIANTS[skill as Skill] ?? {}) },
  ]),
) as Record<Skill, Record<string, string>>;

export const variantLabel = (skill: Skill, variant: string | undefined): string =>
  (variant && VARIANTS[skill][variant]) || 'Genel';

/** DB kısıtıyla aynı biçim: küçük harf, rakam, tire; en fazla 30 karakter. */
export const VARIANT_RE = /^[a-z0-9-]{1,30}$/;
