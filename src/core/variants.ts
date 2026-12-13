import type { Skill } from './types';

/**
 * Üçüncü etiket düzeyi: konu (categories.ts) › alt başlık (Skill) › tip. Her prosedürel üreteç ürettiği sorunun
 * tipini `Question.variant` ile işaretler; kimlikler kısa ve kalıcıdır (DB `answers.variant`'a yazılır: değiştirme,
 * yalnızca ekle). Etiketler veli raporu ve çalışma ekranı için Türkçe.
 */
export const VARIANTS: Record<Skill, Record<string, string>> = {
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

export const variantLabel = (skill: Skill, variant: string | undefined): string =>
  (variant && VARIANTS[skill][variant]) || 'Genel';

/** DB kısıtıyla aynı biçim: küçük harf, rakam, tire; en fazla 30 karakter. */
export const VARIANT_RE = /^[a-z0-9-]{1,30}$/;
