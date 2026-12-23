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
    'count-step': 'Sayısı değişen şekil',
  },
  matrix: {
    'row-col': 'Satır ve sütun',
    latin: 'Her satırda bir kez',
    overlap: 'Üst üste binme',
    xor: 'Çakışanı silme',
    slice: 'Dilim birleştirme',
    dots: 'Nokta ve konum',
    'count-step': 'Artan parça sayısı',
    'rotate-step': 'Adım adım dönen şekil',
  },
  number: {
    add: 'Sabit artış',
    sub: 'Sabit azalış',
    alternating: 'Dönüşümlü adım',
    double: 'İki katına çıkma',
    'growing-step': 'Artan fark',
    fibonacci: 'İki sayının toplamı',
    'two-op': 'İki işlemli kural',
    interleaved: 'İç içe iki dizi',
    'table-rule': 'Tablo kuralı',
    'number-machine': 'Sayı makinesi',
    'shape-number': 'Şekil ve sayı ilişkisi',
  },
  memory: {
    'grid-recall': 'Kutu ezberleme',
    recognize: 'Görseli tanıma',
    'missing-item': 'Eksik görsel',
    'sequence-recall': 'Sıralı görsel',
    'pair-recall': 'Eşli görsel',
  },
  mirror: {
    grid: 'Kareli şekil',
    compound: 'Katmanlı şekil',
    diagonal: 'Çapraz ayna',
    double: 'Çift ayna',
    clock: 'Aynadaki saat',
    text: 'Aynadaki yazı ve sayı',
    water: 'Sudaki yansıma',
    symmetric: 'Simetri',
    object: 'Nesnenin aynası',
  },
  rotation: {
    'grid-rotate': 'Şekil döndürme',
    'odd-mirror': 'Ayna olanı bulma',
    'rotate-sequence': 'Dönme dizisi',
    'same-turn': 'Aynı şekilde çevirme',
    'mirror-letter': 'Ters harf',
    'cube-block': 'Küp yapı döndürme',
    wheel: 'Dönme dolap ve ibre',
    tray: 'Yuvarlak masa',
    object: 'Nesne döndürme',
    slide: 'Zihinde öteleme',
  },
  analogy: {
    color: 'Renk değişimi',
    shape: 'Şekil değişimi',
    'color-swap': 'İç-dış renk takası',
    rotate: 'Dönme değişimi',
    overlap: 'Kesişim değişimi',
    compound: 'Çift değişim',
    count: 'Sayı değişimi',
    fill: 'Dolu-boş değişimi',
  },
  cipher: {
    forward: 'Şekilden sayıya',
    'ignore-color': 'Rengi yok sayma',
    reverse: 'Sayıdan şekle',
    'match-color': 'Şekil ve renk eşleme',
    table: 'Tablo şifresi',
    swap: 'Yer değiştirme kodu',
    'multi-step': 'Çok aşamalı şifre',
  },
  subgrid: {
    'color-only': 'Renkli desen',
    symbol: 'Sembollü desen',
    'count-sequence': 'Diziyi sayma',
    'same-sequence': 'Aynı dizi',
  },
  complete: {
    'missing-piece': 'Eksik parça',
    'jigsaw-square': 'Kesik kare',
    patterned: 'Desenli kare',
    'two-pieces': 'İki parçalı kare',
  },
  odd: {
    emoji: 'Kavram grubu',
    color: 'Farklı renk',
    shape: 'Farklı şekil',
    dots: 'Nokta sayısı',
    mirror: 'Ayna görüntüsü',
    'sides-dots': 'Kenar-nokta uyumu',
    'inner-shape': 'İç-dış şekil uyumu',
    direction: 'Farklı yön',
    fill: 'Farklı doluluk',
    'pair-rule': 'Kuralı farklı ikili',
  },
  shadow: {
    direct: 'Doğrudan gölge',
    mirrored: 'Ters gölge',
    stacked: 'Üst üste şekiller',
    'whose-shadow': 'Gölge kimin',
    group: 'Grup gölgesi',
  },
  assemble: {
    fixed: 'Düz birleştirme',
    rotated: 'Dönmüş parçalar',
    'which-pieces': 'Hangi parçalar',
    'scrambled-picture': 'Karışık resim',
  },
  cubes: {
    'stack-count': 'Küp sayma',
    'hidden-cubes': 'Görünmeyen küpler',
    'fill-box': 'Kutuyu doldurma',
    'color-count': 'Renkli küp sayma',
    neighbors: 'Komşu küpler',
    compare: 'Yapıları karşılaştırma',
  },
  relation: {
    analogy: 'Kavram eşleştirme',
    'reverse-analogy': 'Ters eşleştirme',
    sequence: 'Olay sıralama',
    'figure-pair': 'Şekil ikilisi ilişkisi',
  },
  balance: {
    'single-scale': 'Tek terazi',
    'double-scale': 'Çift terazi',
    equation: 'Birim eşitliği',
  },
  fold: {
    'single-fold': 'Tek katlama',
    'double-fold': 'Çift katlama',
    'diagonal-fold': 'Çapraz katlama',
    holes: 'Delik açma',
    'edge-cut': 'Kenar kesme',
    transparent: 'Saydam kâğıt',
  },
  closure: {
    'masked-figure': 'Örtülü figür',
    wallpaper: 'Duvar kâğıdı',
    'missing-part': 'Eksik bölüm',
  },
  puzzle: {
    'rect-cut': 'Düz kesim',
    'angled-cut': 'Eğik kesim',
    jigsaw: 'Düz yapboz',
    'picture-jigsaw': 'Resimli yapboz',
    'piece-place': 'Parçanın yeri',
  },
  hidden: {
    digits: 'Yalnızca rakam',
    mixed: 'Harf ve rakam',
    'paint-letter': 'Boyayınca çıkan harf',
    'letter-filter': 'Harf eleme',
    'picture-key': 'Resimli şifre',
    'arrow-walk': 'Ok şifresi',
  },
  count: {
    square: 'Kare sayma',
    triangle: 'Üçgen sayma',
    objects: 'Nesne sayma',
    'picture-shapes': 'Resimdeki şekiller',
  },
  topview: {
    top: 'Üstten görünüş',
    side: 'Yandan görünüş',
    'plan-to-model': 'Plandan yapı',
    'height-map': 'Yükseklik haritası',
    'objects-top': 'Cisimleri tepeden',
    map: 'Kuşbakışı harita',
  },
  span: {
    'order-recall': 'Sıralı konum',
    'marked-cells': 'İşaretli kutular',
    'shape-places': 'Şekillerin yerleri',
    'single-place': 'Tek konum',
    'lost-place': 'Kaybolan konum',
  },
  difference: {
    'count-diff': 'Fark sayma',
    'where-changed': 'Değişen yer',
    identical: 'Tıpatıp aynısı',
    'odd-ornament': 'Farklı süsleme',
  },
  constancy: {
    scale: 'Yalnızca ölçek',
    'scale-rotate': 'Ölçek ve dönme',
    embedded: 'Gizlenmiş şekil',
  },
  negative: {
    'invert-grid': 'Renk tersleme',
    cutout: 'Kesilen parça',
    'invert-half': 'Ters renkli yarım',
  },
  cubenet: {
    'valid-net': 'Küp olan açınım',
    opposite: 'Karşı yüz',
    'net-to-cube': 'Açınımdan küpe',
    rolling: 'Yuvarlanan küp',
  },
  path: {
    arrows: 'Ok takibi',
    repeat: 'Tekrarlı kod',
    'route-arrows': 'Yolun okları',
    'reverse-route': 'Ters yol',
    turns: 'Yön değiştirme',
  },
  verbal: { genel: 'Sözel soru' },
};

/**
 * Yalnızca hazır görselli sorularda (src/core/ready.ts) bulunan tipler: üreteç henüz üretemiyor. Üretece bir tip
 * kazandırılınca buradan GENERATED_VARIANTS'a taşınır (variantTargeting.test üretecin hepsine ulaştığını denetler).
 */
export const READY_ONLY_VARIANTS: Partial<Record<Skill, Record<string, string>>> = {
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
