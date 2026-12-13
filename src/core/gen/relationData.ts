import type { EmojiItem } from '../types';

export type RelationGroupId =
  | 'animal_food'
  | 'living_young'
  | 'living_home'
  | 'transport_env'
  | 'profession_tool'
  | 'tool_target'
  | 'whole_part'
  | 'day_night';

export type RelationPair = {
  left: EmojiItem;
  right: EmojiItem;
};

export type RelationGroup = {
  id: RelationGroupId;
  pairs: readonly RelationPair[];
};

/**
 * İlişkilendirme (A→B :: C→?) veri tablosu.
 * Her satır 1. sınıf çocuğunun kolayca tanıyacağı, tek anlamlı ve görsel olarak ayırt edilir emojilerden seçilmiştir.
 */
export const RELATION_GROUPS: readonly RelationGroup[] = [
  {
    id: 'animal_food',
    pairs: [
      // Maymun muz yer
      { left: { emoji: '🐒', label: 'Maymun' }, right: { emoji: '🍌', label: 'Muz' } },
      // Tavşan havuç yer
      { left: { emoji: '🐇', label: 'Tavşan' }, right: { emoji: '🥕', label: 'Havuç' } },
      // Fare peynir yer
      { left: { emoji: '🐭', label: 'Fare' }, right: { emoji: '🧀', label: 'Peynir' } },
      // Ayı bal yer
      { left: { emoji: '🐻', label: 'Ayı' }, right: { emoji: '🍯', label: 'Bal' } },
      // Köpek kemik yer
      { left: { emoji: '🐕', label: 'Köpek' }, right: { emoji: '🦴', label: 'Kemik' } },
      // Sincap fındık yer
      { left: { emoji: '🐿️', label: 'Sincap' }, right: { emoji: '🌰', label: 'Fındık' } },
      // Kurbağa sinek yer
      { left: { emoji: '🐸', label: 'Kurbağa' }, right: { emoji: '🪰', label: 'Sinek' } },
      // Tavuk mısır yer
      { left: { emoji: '🐔', label: 'Tavuk' }, right: { emoji: '🌽', label: 'Mısır' } },
    ],
  },
  {
    id: 'living_young',
    pairs: [
      // Tavuğun yavrusu civcivdir
      { left: { emoji: '🐔', label: 'Tavuk' }, right: { emoji: '🐥', label: 'Civciv' } },
      // Kelebeğin yavrusu/önceki hali tırtıldır
      { left: { emoji: '🦋', label: 'Kelebek' }, right: { emoji: '🐛', label: 'Tırtıl' } },
      // Yetişkin insanın küçüğü bebektir
      { left: { emoji: '🧑', label: 'Yetişkin' }, right: { emoji: '👶', label: 'Bebek' } },
      // Ağacın küçüğü filizdir
      { left: { emoji: '🌳', label: 'Ağaç' }, right: { emoji: '🌱', label: 'Filiz' } },
    ],
  },
  {
    id: 'living_home',
    pairs: [
      // Örümceğin yuvası örümcek ağıdır
      { left: { emoji: '🕷️', label: 'Örümcek' }, right: { emoji: '🕸️', label: 'Örümcek ağı' } },
      // Balık denizde yaşar
      { left: { emoji: '🐟', label: 'Balık' }, right: { emoji: '🌊', label: 'Deniz' } },
      // Deve çölde yaşar
      { left: { emoji: '🐪', label: 'Deve' }, right: { emoji: '🏜️', label: 'Çöl' } },
      // İnsan evde yaşar
      { left: { emoji: '🧑', label: 'İnsan' }, right: { emoji: '🏠', label: 'Ev' } },
      // Penguen kutuplarda yaşar
      { left: { emoji: '🐧', label: 'Penguen' }, right: { emoji: '❄️', label: 'Kutup' } },
      // Ayı ormanda yaşar
      { left: { emoji: '🐻', label: 'Ayı' }, right: { emoji: '🌲', label: 'Orman' } },
    ],
  },
  {
    id: 'transport_env',
    pairs: [
      // Araba karayolunda gider
      { left: { emoji: '🚗', label: 'Araba' }, right: { emoji: '🛣️', label: 'Karayolu' } },
      // Tren demiryolunda gider
      { left: { emoji: '🚂', label: 'Tren' }, right: { emoji: '🛤️', label: 'Demiryolu' } },
      // Gemi denizde gider
      { left: { emoji: '🚢', label: 'Gemi' }, right: { emoji: '🌊', label: 'Deniz' } },
      // Uçak gökyüzünde uçar
      { left: { emoji: '✈️', label: 'Uçak' }, right: { emoji: '☁️', label: 'Gökyüzü' } },
      // Roket uzaya gider
      { left: { emoji: '🚀', label: 'Roket' }, right: { emoji: '🪐', label: 'Uzay' } },
      // Traktör tarlada çalışır
      { left: { emoji: '🚜', label: 'Traktör' }, right: { emoji: '🌾', label: 'Tarla' } },
      // Kızak karda kayar
      { left: { emoji: '🛷', label: 'Kızak' }, right: { emoji: '❄️', label: 'Kar' } },
      // Teleferik dağda gider
      { left: { emoji: '🚠', label: 'Teleferik' }, right: { emoji: '🏔️', label: 'Dağ' } },
    ],
  },
  {
    id: 'profession_tool',
    pairs: [
      // Polis polis arabası kullanır
      { left: { emoji: '👮', label: 'Polis' }, right: { emoji: '🚓', label: 'Polis arabası' } },
      // İtfaiyeci yangın söndürücü kullanır
      { left: { emoji: '🧑‍🚒', label: 'İtfaiyeci' }, right: { emoji: '🧯', label: 'Yangın söndürücü' } },
      // Doktor ambulans kullanır
      { left: { emoji: '🧑‍⚕️', label: 'Doktor' }, right: { emoji: '🚑', label: 'Ambulans' } },
      // Astronot roket kullanır
      { left: { emoji: '🧑‍🚀', label: 'Astronot' }, right: { emoji: '🚀', label: 'Roket' } },
      // Çiftçi traktör kullanır
      { left: { emoji: '🧑‍🌾', label: 'Çiftçi' }, right: { emoji: '🚜', label: 'Traktör' } },
      // İnşaat işçisi çekiç kullanır
      { left: { emoji: '👷', label: 'İnşaat işçisi' }, right: { emoji: '🔨', label: 'Çekiç' } },
      // Öğretmen kitap kullanır
      { left: { emoji: '🧑‍🏫', label: 'Öğretmen' }, right: { emoji: '📚', label: 'Kitaplar' } },
      // Şarkıcı gitar çalar
      { left: { emoji: '🧑‍🎤', label: 'Şarkıcı' }, right: { emoji: '🎸', label: 'Gitar' } },
    ],
  },
  {
    id: 'tool_target',
    pairs: [
      // Anahtar kilidi açar
      { left: { emoji: '🔑', label: 'Anahtar' }, right: { emoji: '🔒', label: 'Kilit' } },
      // Kalem deftere yazar
      { left: { emoji: '✏️', label: 'Kalem' }, right: { emoji: '📓', label: 'Defter' } },
      // Diş fırçası dişi temizler
      { left: { emoji: '🪥', label: 'Diş fırçası' }, right: { emoji: '🦷', label: 'Diş' } },
      // İngiliz anahtarı cıvatayı sıkar
      { left: { emoji: '🔧', label: 'İngiliz anahtarı' }, right: { emoji: '🔩', label: 'Cıvata' } },
      // Şemsiye yağmurda kullanılır
      { left: { emoji: '☂️', label: 'Şemsiye' }, right: { emoji: '🌧️', label: 'Yağmur' } },
      // Teleskop yıldızlara bakmak için kullanılır
      { left: { emoji: '🔭', label: 'Teleskop' }, right: { emoji: '⭐', label: 'Yıldız' } },
      // İğne tişört/kumaş dikmek için kullanılır
      { left: { emoji: '🪡', label: 'İğne' }, right: { emoji: '👕', label: 'Tişört' } },
    ],
  },
  {
    id: 'whole_part',
    pairs: [
      // Ağacın parçası yapraktır
      { left: { emoji: '🌳', label: 'Ağaç' }, right: { emoji: '🍃', label: 'Yaprak' } },
      // Kitabın parçası sayfadır
      { left: { emoji: '📖', label: 'Kitap' }, right: { emoji: '📄', label: 'Sayfa' } },
      // Evin parçası tuğladır
      { left: { emoji: '🏠', label: 'Ev' }, right: { emoji: '🧱', label: 'Tuğla' } },
      // Köpeğin parçası patisidir
      { left: { emoji: '🐕', label: 'Köpek' }, right: { emoji: '🐾', label: 'Pati' } },
      // Kuşun parçası tüydür
      { left: { emoji: '🐦', label: 'Kuş' }, right: { emoji: '🪶', label: 'Tüy' } },
      // Pastanın parçası pasta dilimidir
      { left: { emoji: '🎂', label: 'Pasta' }, right: { emoji: '🍰', label: 'Pasta dilimi' } },
      // İnsanın parçası eldir
      { left: { emoji: '🧑', label: 'İnsan' }, right: { emoji: '✋', label: 'El' } },
    ],
  },
  {
    id: 'day_night',
    pairs: [
      // Gündüz güneş, gece ay vardır
      { left: { emoji: '☀️', label: 'Güneş' }, right: { emoji: '🌙', label: 'Ay' } },
      // Horoz gündüz, baykuş gece aktiftir
      { left: { emoji: '🐓', label: 'Horoz' }, right: { emoji: '🦉', label: 'Baykuş' } },
      // Gündüz şehri ve gece şehri
      { left: { emoji: '🏙️', label: 'Gündüz şehri' }, right: { emoji: '🌃', label: 'Gece şehri' } },
      // Güneş gözlüğü gündüz, el feneri gece kullanılır
      { left: { emoji: '🕶️', label: 'Güneş gözlüğü' }, right: { emoji: '🔦', label: 'El feneri' } },
      // Kelebek gündüz, yarasa gece uçar
      { left: { emoji: '🦋', label: 'Kelebek' }, right: { emoji: '🦇', label: 'Yarasa' } },
    ],
  },
];

/** İkincil çağrışım nedeniyle çeldirici olarak seçilmemesi gereken yakın eşler. */
export const RELATION_AVOID_DISTRACTORS: Readonly<Record<string, readonly string[]>> = {
  // Gündüz-gece uçan canlılar birbirinin yerine çeldirici olmasın
  '🐓': ['🦇'],
  // Kelebek için başka gece canlısı çeldirici olmasın
  '🦋': ['🦉'],
  // Baykuş için başka gündüz canlısı çeldirici olmasın
  '🦉': ['🦋'],
  // Yarasa için başka gündüz canlısı çeldirici olmasın
  '🦇': ['🐓'],
  // Kuş ormanda da yaşayabildiği için orman çeldirici olmasın
  '🐦': ['🌲'],
  // Orman için kuş çeldirici olmasın
  '🌲': ['🐦'],
  // Deniz penguenle de çağrışım yapmasın
  '🌊': ['🐧'],
  // Penguen için deniz çeldirici olmasın
  '🐧': ['🌊'],
};

/**
 * Bir emojinin diğer nesneyi görsel olarak zaten gösterdiği çiftler (ör. dedektif elinde büyüteç).
 * İlişki kurmadan doğrudan görsel eşlemeyi önlemek için analoji sorularında kullanılmaz.
 */
export const RELATION_VISUAL_OVERLAP_PAIRS: readonly (readonly [string, string])[] = [
  ['🕵️', '🔍'],
  ['🕵️', '🔎'],
  ['🧑‍🍳', '🍳'],
  ['🧑‍🎨', '🎨'],
  ['🧑‍⚕️', '🩺'],
  ['🥄', '🥣'],
  ['🧑‍🚒', '🚒'],
  ['🧑‍✈️', '✈️'],
];

export type EventSequence = {
  id: string;
  tier: 'concrete' | 'abstract';
  steps: readonly [EmojiItem, EmojiItem, EmojiItem];
  /** Son adım sorulurken kullanılan aynı temadan, sıraya uymayan çeldiriciler. */
  distractors: readonly EmojiItem[];
  /** Orta adım sorulurken (d5) kategori uyumu için tercih edilen tema çeldiricileri. */
  middleDistractors?: readonly EmojiItem[];
};

/** 3 adımlı olay sıralama dizileri (ilk iki adım benzersiz). */
export const EVENT_SEQUENCES: readonly EventSequence[] = [
  // Yumurta → çatlayan yumurta → tavuk
  {
    id: 'chick',
    tier: 'concrete',
    steps: [
      { emoji: '🥚', label: 'Yumurta' },
      { emoji: '🐣', label: 'Çatlayan yumurta' },
      { emoji: '🐔', label: 'Tavuk' },
    ],
    distractors: [
      { emoji: '🐑', label: 'Koyun' },
      { emoji: '🐄', label: 'İnek' },
      { emoji: '🐇', label: 'Tavşan' },
      { emoji: '🐐', label: 'Keçi' },
    ],
  },
  // Filiz → fidan → ağaç
  {
    id: 'tree',
    tier: 'concrete',
    steps: [
      { emoji: '🌱', label: 'Filiz' },
      { emoji: '🌿', label: 'Fidan' },
      { emoji: '🌳', label: 'Ağaç' },
    ],
    distractors: [
      { emoji: '🌵', label: 'Kaktüs' },
      { emoji: '🍄', label: 'Mantar' },
      { emoji: '🍁', label: 'Sonbahar yaprağı' },
      { emoji: '🍀', label: 'Yonca' },
    ],
  },
  // Bebek → çocuk → dede
  {
    id: 'human_growth',
    tier: 'concrete',
    steps: [
      { emoji: '👶', label: 'Bebek' },
      { emoji: '🧒', label: 'Çocuk' },
      { emoji: '👴', label: 'Dede' },
    ],
    distractors: [
      { emoji: '🤖', label: 'Robot' },
      { emoji: '👽', label: 'Uzaylı' },
      { emoji: '⛄', label: 'Kardan adam' },
      { emoji: '🧸', label: 'Oyuncak ayı' },
    ],
  },
  // Yumurta → tırtıl → kelebek
  {
    id: 'butterfly',
    tier: 'concrete',
    steps: [
      { emoji: '🥚', label: 'Yumurta' },
      { emoji: '🐛', label: 'Tırtıl' },
      { emoji: '🦋', label: 'Kelebek' },
    ],
    distractors: [
      { emoji: '🐝', label: 'Arı' },
      { emoji: '🐞', label: 'Uğur böceği' },
      { emoji: '🐜', label: 'Karınca' },
      { emoji: '🐌', label: 'Salyangoz' },
    ],
  },
  // İnek → süt → peynir
  {
    id: 'dairy',
    tier: 'concrete',
    steps: [
      { emoji: '🐄', label: 'İnek' },
      { emoji: '🥛', label: 'Süt' },
      { emoji: '🧀', label: 'Peynir' },
    ],
    distractors: [
      { emoji: '🍎', label: 'Elma' },
      { emoji: '🍞', label: 'Ekmek' },
      { emoji: '🍯', label: 'Bal' },
      { emoji: '🥕', label: 'Havuç' },
    ],
  },
  // Çiçek → arı → bal
  {
    id: 'honey',
    tier: 'concrete',
    steps: [
      { emoji: '🌸', label: 'Çiçek' },
      { emoji: '🐝', label: 'Arı' },
      { emoji: '🍯', label: 'Bal' },
    ],
    distractors: [
      { emoji: '🧀', label: 'Peynir' },
      { emoji: '🥛', label: 'Süt' },
      { emoji: '🍓', label: 'Çilek' },
      { emoji: '🍞', label: 'Ekmek' },
    ],
    middleDistractors: [
      { emoji: '🐞', label: 'Uğur böceği' },
      { emoji: '🦋', label: 'Kelebek' },
      { emoji: '🐜', label: 'Karınca' },
      { emoji: '🐌', label: 'Salyangoz' },
    ],
  },
  // Bulut → yağmur → gökkuşağı
  {
    id: 'rainbow',
    tier: 'concrete',
    steps: [
      { emoji: '☁️', label: 'Bulut' },
      { emoji: '🌧️', label: 'Yağmur' },
      { emoji: '🌈', label: 'Gökkuşağı' },
    ],
    distractors: [
      { emoji: '❄️', label: 'Kar' },
      { emoji: '🌙', label: 'Ay' },
      { emoji: '⭐', label: 'Yıldız' },
      { emoji: '⛄', label: 'Kardan adam' },
    ],
  },
  // Yeni ay → yarım ay → dolunay
  {
    id: 'moon',
    tier: 'abstract',
    steps: [
      { emoji: '🌑', label: 'Yeni ay' },
      { emoji: '🌓', label: 'Yarım ay' },
      { emoji: '🌕', label: 'Dolunay' },
    ],
    distractors: [
      { emoji: '☀️', label: 'Güneş' },
      { emoji: '⭐', label: 'Yıldız' },
      { emoji: '☁️', label: 'Bulut' },
      { emoji: '🌍', label: 'Dünya' },
    ],
  },
  // Buğday → ekmek → sandviç
  {
    id: 'bread',
    tier: 'abstract',
    steps: [
      { emoji: '🌾', label: 'Buğday' },
      { emoji: '🍞', label: 'Ekmek' },
      { emoji: '🥪', label: 'Sandviç' },
    ],
    distractors: [
      { emoji: '🍎', label: 'Elma' },
      { emoji: '🍉', label: 'Karpuz' },
      { emoji: '🍌', label: 'Muz' },
      { emoji: '🍓', label: 'Çilek' },
    ],
  },
  // Koyun → yün yumağı → atkı
  {
    id: 'wool',
    tier: 'abstract',
    steps: [
      { emoji: '🐑', label: 'Koyun' },
      { emoji: '🧶', label: 'Yün yumağı' },
      { emoji: '🧣', label: 'Atkı' },
    ],
    distractors: [
      { emoji: '👓', label: 'Gözlük' },
      { emoji: '👢', label: 'Çizme' },
      { emoji: '👜', label: 'Çanta' },
      { emoji: '👑', label: 'Taç' },
    ],
    middleDistractors: [
      { emoji: '🪵', label: 'Odun' },
      { emoji: '🧱', label: 'Tuğla' },
      { emoji: '📄', label: 'Sayfa' },
      { emoji: '🎨', label: 'Boya paleti' },
    ],
  },
  // Gün doğumu → güneş → ay
  {
    id: 'day_cycle',
    tier: 'abstract',
    steps: [
      { emoji: '🌅', label: 'Gün doğumu' },
      { emoji: '☀️', label: 'Güneş' },
      { emoji: '🌙', label: 'Ay' },
    ],
    distractors: [
      { emoji: '☁️', label: 'Bulut' },
      { emoji: '🌈', label: 'Gökkuşağı' },
      { emoji: '❄️', label: 'Kar' },
      { emoji: '🌧️', label: 'Yağmur' },
    ],
  },
  // Çam ağacı → odun → sandalye
  {
    id: 'woodwork',
    tier: 'abstract',
    steps: [
      { emoji: '🌲', label: 'Çam ağacı' },
      { emoji: '🪵', label: 'Odun' },
      { emoji: '🪑', label: 'Sandalye' },
    ],
    distractors: [
      { emoji: '📺', label: 'Televizyon' },
      { emoji: '💡', label: 'Ampul' },
      { emoji: '🛁', label: 'Küvet' },
      { emoji: '☎️', label: 'Telefon' },
    ],
    middleDistractors: [
      { emoji: '🧱', label: 'Tuğla' },
      { emoji: '🧶', label: 'Yün yumağı' },
      { emoji: '🍄', label: 'Mantar' },
      { emoji: '🌸', label: 'Çiçek' },
    ],
  },
];

/** Olay sıralama ve yedek çeldiriciler için süreçlerle ilgisiz günlük nesneler. */
export const SEQUENCE_UNRELATED_POOL: readonly EmojiItem[] = [
  // Futbol topu
  { emoji: '⚽', label: 'Futbol topu' },
  // Gitar
  { emoji: '🎸', label: 'Gitar' },
  // Balon
  { emoji: '🎈', label: 'Balon' },
  // Sırt çantası
  { emoji: '🎒', label: 'Sırt çantası' },
  // Anahtar
  { emoji: '🔑', label: 'Anahtar' },
  // Çalar saat
  { emoji: '⏰', label: 'Çalar saat' },
  // Araba
  { emoji: '🚗', label: 'Araba' },
  // Spor ayakkabı
  { emoji: '👟', label: 'Spor ayakkabı' },
  // Kitaplar
  { emoji: '📚', label: 'Kitaplar' },
  // Şemsiye
  { emoji: '☂️', label: 'Şemsiye' },
];

export type EmojiOddTag =
  | 'food'
  | 'fruit'
  | 'vegetable'
  | 'animal'
  | 'bird'
  | 'flying'
  | 'flightless'
  | 'sea'
  | 'land'
  | 'farm'
  | 'wild'
  | 'vehicle'
  | 'land_vehicle'
  | 'water_vehicle'
  | 'air_vehicle'
  | 'wheeled'
  | 'stationery'
  | 'writing_reading'
  | 'cutting'
  | 'fastening'
  | 'clothing'
  | 'body_clothing'
  | 'footwear'
  | 'music'
  | 'round'
  | 'color_red'
  | 'color_yellow'
  | 'color_green'
  | 'color_blue'
  | 'color_orange'
  | 'color_brown'
  | 'color_white'
  | 'color_black'
  | 'color_purple'
  | 'color_pink'
  | 'color_gray';

export type EmojiOddEntry = {
  item: EmojiItem;
  tags: readonly EmojiOddTag[];
};

/** Resimli "farklı olanı bul" için kategori ve görsel özellik etiketli öğe tablosu. */
export const EMOJI_ODD_ITEMS: readonly EmojiOddEntry[] = [
  // --- Meyveler ---
  // Kırmızı ve yuvarlak elma
  { item: { emoji: '🍎', label: 'Elma' }, tags: ['food', 'fruit', 'round', 'color_red'] },
  // Sarı muz
  { item: { emoji: '🍌', label: 'Muz' }, tags: ['food', 'fruit', 'color_yellow'] },
  // Mor üzüm
  { item: { emoji: '🍇', label: 'Üzüm' }, tags: ['food', 'fruit', 'color_purple'] },
  // Yeşil armut
  { item: { emoji: '🍐', label: 'Armut' }, tags: ['food', 'fruit', 'color_green'] },
  // Turuncu ve yuvarlak portakal
  { item: { emoji: '🍊', label: 'Portakal' }, tags: ['food', 'fruit', 'round', 'color_orange'] },
  // Kırmızı çilek
  { item: { emoji: '🍓', label: 'Çilek' }, tags: ['food', 'fruit', 'color_red'] },
  // Yeşil-kırmızı karpuz
  { item: { emoji: '🍉', label: 'Karpuz' }, tags: ['food', 'fruit', 'color_green', 'color_red'] },
  // Sarı ananas
  { item: { emoji: '🍍', label: 'Ananas' }, tags: ['food', 'fruit', 'color_yellow'] },

  // --- Sebzeler ---
  // Turuncu havuç
  { item: { emoji: '🥕', label: 'Havuç' }, tags: ['food', 'vegetable', 'color_orange'] },
  // Yeşil brokoli
  { item: { emoji: '🥦', label: 'Brokoli' }, tags: ['food', 'vegetable', 'color_green'] },
  // Mor patlıcan
  { item: { emoji: '🍆', label: 'Patlıcan' }, tags: ['food', 'vegetable', 'color_purple'] },
  // Sarı mısır
  { item: { emoji: '🌽', label: 'Mısır' }, tags: ['food', 'vegetable', 'color_yellow'] },
  // Kahverengi ve yuvarlak soğan
  { item: { emoji: '🧅', label: 'Soğan' }, tags: ['food', 'vegetable', 'round', 'color_brown'] },
  // Kahverengi patates
  { item: { emoji: '🥔', label: 'Patates' }, tags: ['food', 'vegetable', 'color_brown'] },

  // --- Uçan yabani kuşlar ---
  // Kahverengi kartal
  { item: { emoji: '🦅', label: 'Kartal' }, tags: ['animal', 'bird', 'flying', 'wild', 'color_brown'] },
  // Kahverengi baykuş
  { item: { emoji: '🦉', label: 'Baykuş' }, tags: ['animal', 'bird', 'flying', 'wild', 'color_brown'] },
  // Yeşil-kırmızı papağan
  { item: { emoji: '🦜', label: 'Papağan' }, tags: ['animal', 'bird', 'flying', 'wild', 'color_green', 'color_red'] },
  // Beyaz güvercin
  { item: { emoji: '🕊️', label: 'Güvercin' }, tags: ['animal', 'bird', 'flying', 'wild', 'color_white'] },
  // Pembe flamingo
  { item: { emoji: '🦩', label: 'Flamingo' }, tags: ['animal', 'bird', 'flying', 'wild', 'color_pink'] },

  // --- Uçamayan kuşlar ---
  // Çiftlik kuşu tavuk
  { item: { emoji: '🐔', label: 'Tavuk' }, tags: ['animal', 'bird', 'flightless', 'farm', 'color_white'] },
  // Denizde yüzen uçamayan penguen
  { item: { emoji: '🐧', label: 'Penguen' }, tags: ['animal', 'bird', 'flightless', 'sea', 'wild', 'color_black', 'color_white'] },
  // Çiftlik kuşu hindi
  { item: { emoji: '🦃', label: 'Hindi' }, tags: ['animal', 'bird', 'flightless', 'farm', 'color_brown'] },

  // --- Deniz canlıları ---
  // Mavi balık
  { item: { emoji: '🐟', label: 'Balık' }, tags: ['animal', 'sea', 'color_blue'] },
  // Mor-pembe ahtapot
  { item: { emoji: '🐙', label: 'Ahtapot' }, tags: ['animal', 'sea', 'color_purple', 'color_pink'] },
  // Kırmızı yengeç
  { item: { emoji: '🦀', label: 'Yengeç' }, tags: ['animal', 'sea', 'color_red'] },
  // Mavi balina
  { item: { emoji: '🐳', label: 'Balina' }, tags: ['animal', 'sea', 'color_blue'] },
  // Gri köpekbalığı
  { item: { emoji: '🦈', label: 'Köpekbalığı' }, tags: ['animal', 'sea', 'color_gray'] },
  // Sarı-kahverengi balon balığı
  { item: { emoji: '🐡', label: 'Balon balığı' }, tags: ['animal', 'sea', 'color_yellow', 'color_brown'] },

  // --- Çiftlik kara hayvanları ---
  // Beyaz-siyah inek
  { item: { emoji: '🐄', label: 'İnek' }, tags: ['animal', 'land', 'farm', 'color_white', 'color_black'] },
  // Beyaz koyun
  { item: { emoji: '🐑', label: 'Koyun' }, tags: ['animal', 'land', 'farm', 'color_white'] },
  // Kahverengi at
  { item: { emoji: '🐎', label: 'At' }, tags: ['animal', 'land', 'farm', 'color_brown'] },
  // Kahverengi-beyaz keçi
  { item: { emoji: '🐐', label: 'Keçi' }, tags: ['animal', 'land', 'farm', 'color_brown', 'color_white'] },

  // --- Vahşi kara hayvanları ---
  // Gri gergedan (aslan 🦁 yalnızca yüz emojisi, diğerleri tam vücut)
  { item: { emoji: '🦏', label: 'Gergedan' }, tags: ['animal', 'land', 'wild', 'color_gray'] },
  // Gri fil
  { item: { emoji: '🐘', label: 'Fil' }, tags: ['animal', 'land', 'wild', 'color_gray'] },
  // Sarı-kahverengi zürafa
  { item: { emoji: '🦒', label: 'Zürafa' }, tags: ['animal', 'land', 'wild', 'color_yellow', 'color_brown'] },
  // Siyah-beyaz zebra
  { item: { emoji: '🦓', label: 'Zebra' }, tags: ['animal', 'land', 'wild', 'color_black', 'color_white'] },
  // Turuncu kaplan
  { item: { emoji: '🐅', label: 'Kaplan' }, tags: ['animal', 'land', 'wild', 'color_orange'] },
  // Kahverengi kanguru
  { item: { emoji: '🦘', label: 'Kanguru' }, tags: ['animal', 'land', 'wild', 'color_brown'] },

  // --- Kara taşıtları ---
  // Kırmızı araba
  { item: { emoji: '🚗', label: 'Araba' }, tags: ['vehicle', 'land_vehicle', 'wheeled', 'color_red'] },
  // Sarı otobüs
  { item: { emoji: '🚌', label: 'Otobüs' }, tags: ['vehicle', 'land_vehicle', 'wheeled', 'color_yellow'] },
  // Mavi bisiklet
  { item: { emoji: '🚲', label: 'Bisiklet' }, tags: ['vehicle', 'land_vehicle', 'wheeled', 'color_blue'] },
  // Siyah tren
  { item: { emoji: '🚂', label: 'Tren' }, tags: ['vehicle', 'land_vehicle', 'wheeled', 'color_black'] },
  // Yeşil traktör
  { item: { emoji: '🚜', label: 'Traktör' }, tags: ['vehicle', 'land_vehicle', 'wheeled', 'color_green'] },

  // --- Hava ve deniz taşıtları ---
  // Beyaz-gri uçak
  { item: { emoji: '✈️', label: 'Uçak' }, tags: ['vehicle', 'air_vehicle', 'color_white', 'color_gray'] },
  // Mavi-gri helikopter
  { item: { emoji: '🚁', label: 'Helikopter' }, tags: ['vehicle', 'air_vehicle', 'color_blue', 'color_gray'] },
  // Beyaz-kırmızı gemi
  { item: { emoji: '🚢', label: 'Gemi' }, tags: ['vehicle', 'water_vehicle', 'color_white', 'color_red'] },
  // Beyaz yelkenli
  { item: { emoji: '⛵', label: 'Yelkenli' }, tags: ['vehicle', 'water_vehicle', 'color_white'] },

  // --- Kırtasiye ---
  // Sarı kurşun kalem
  { item: { emoji: '✏️', label: 'Kalem' }, tags: ['stationery', 'writing_reading', 'color_yellow'] },
  // Beyaz açık kitap
  { item: { emoji: '📖', label: 'Kitap' }, tags: ['stationery', 'writing_reading', 'color_white'] },
  // Siyah defter
  { item: { emoji: '📓', label: 'Defter' }, tags: ['stationery', 'writing_reading', 'color_black'] },
  // Kırmızı boya kalemi
  { item: { emoji: '🖍️', label: 'Boya kalemi' }, tags: ['stationery', 'writing_reading', 'color_red'] },
  // Mavi tükenmez kalem
  { item: { emoji: '🖊️', label: 'Tükenmez kalem' }, tags: ['stationery', 'writing_reading', 'color_blue'] },
  // Kırmızı-gri kesici makas
  { item: { emoji: '✂️', label: 'Makas' }, tags: ['stationery', 'cutting', 'color_red', 'color_gray'] },
  // Gri tutturucu ataş
  { item: { emoji: '📎', label: 'Ataş' }, tags: ['stationery', 'fastening', 'color_gray'] },

  // --- Giysi ---
  // Mavi tişört
  { item: { emoji: '👕', label: 'Tişört' }, tags: ['clothing', 'body_clothing', 'color_blue'] },
  // Kahverengi mont
  { item: { emoji: '🧥', label: 'Mont' }, tags: ['clothing', 'body_clothing', 'color_brown'] },
  // Atkı ve eldiven aksesuar: "gövde giysisi" grubunda ikinci bir kural (aksesuar/kışlık) doğuruyordu.
  // Kırmızı atkı
  { item: { emoji: '🧣', label: 'Atkı' }, tags: ['clothing', 'color_red'] },
  // Yeşil eldiven
  { item: { emoji: '🧤', label: 'Eldiven' }, tags: ['clothing', 'color_green'] },
  // Mavi pantolon
  { item: { emoji: '👖', label: 'Pantolon' }, tags: ['clothing', 'body_clothing', 'color_blue'] },
  // Pembe bluz
  { item: { emoji: '👚', label: 'Bluz' }, tags: ['clothing', 'body_clothing', 'color_pink'] },
  // Beyaz-kırmızı spor ayakkabı
  { item: { emoji: '👟', label: 'Spor ayakkabı' }, tags: ['clothing', 'footwear', 'color_white', 'color_red'] },
  // Kahverengi bot
  { item: { emoji: '🥾', label: 'Bot' }, tags: ['clothing', 'footwear', 'color_brown'] },
  // Turuncu sandalet
  { item: { emoji: '👡', label: 'Sandalet' }, tags: ['clothing', 'footwear', 'color_orange'] },

  // --- Müzik aletleri ---
  // Kırmızı gitar
  { item: { emoji: '🎸', label: 'Gitar' }, tags: ['music', 'color_red'] },
  // Siyah-beyaz piyano
  { item: { emoji: '🎹', label: 'Piyano' }, tags: ['music', 'color_black', 'color_white'] },
  // Kırmızı-beyaz davul
  { item: { emoji: '🥁', label: 'Davul' }, tags: ['music', 'color_red', 'color_white'] },
  // Sarı trompet
  { item: { emoji: '🎺', label: 'Trompet' }, tags: ['music', 'color_yellow'] },
  // Kahverengi keman
  { item: { emoji: '🎻', label: 'Keman' }, tags: ['music', 'color_brown'] },
];

export type EmojiOddRecipe = {
  tier: 'top' | 'mid' | 'sub';
  commonTags: readonly EmojiOddTag[];
  oddTags: readonly EmojiOddTag[];
  /** Aynı üst sınıf içi ayrım testleri için üst sınıf etiketi. */
  superTag?: EmojiOddTag;
};

/** Zorluğa göre resimli farklı olanı bul reçeteleri. */
export const EMOJI_ODD_RECIPES: readonly EmojiOddRecipe[] = [
  // --- d1-2: Farklı üst kategoriler ---
  // Meyveler içinde bir taşıt
  { tier: 'top', commonTags: ['fruit'], oddTags: ['vehicle'] },
  // Meyveler içinde bir giysi
  { tier: 'top', commonTags: ['fruit'], oddTags: ['clothing'] },
  // Meyveler içinde bir kırtasiye
  { tier: 'top', commonTags: ['fruit'], oddTags: ['stationery'] },
  // Meyveler içinde bir müzik aleti
  { tier: 'top', commonTags: ['fruit'], oddTags: ['music'] },
  // Taşıtlar içinde bir meyve
  { tier: 'top', commonTags: ['vehicle'], oddTags: ['fruit'] },
  // Taşıtlar içinde bir deniz canlısı
  { tier: 'top', commonTags: ['vehicle'], oddTags: ['sea'] },
  // Taşıtlar içinde bir kuş
  { tier: 'top', commonTags: ['vehicle'], oddTags: ['bird'] },
  // Taşıtlar içinde bir giysi
  { tier: 'top', commonTags: ['vehicle'], oddTags: ['clothing'] },
  // Deniz canlıları içinde bir taşıt
  { tier: 'top', commonTags: ['sea'], oddTags: ['vehicle'] },
  // Deniz canlıları içinde bir giysi
  { tier: 'top', commonTags: ['sea'], oddTags: ['clothing'] },
  // Deniz canlıları içinde bir kırtasiye
  { tier: 'top', commonTags: ['sea'], oddTags: ['stationery'] },
  // Deniz canlıları içinde bir meyve
  { tier: 'top', commonTags: ['sea'], oddTags: ['fruit'] },
  // Kuşlar içinde bir taşıt
  { tier: 'top', commonTags: ['bird'], oddTags: ['vehicle'] },
  // Kuşlar içinde bir giysi
  { tier: 'top', commonTags: ['bird'], oddTags: ['clothing'] },
  // Kuşlar içinde bir kırtasiye
  { tier: 'top', commonTags: ['bird'], oddTags: ['stationery'] },
  // Kuşlar içinde bir müzik aleti
  { tier: 'top', commonTags: ['bird'], oddTags: ['music'] },
  // Kırtasiye içinde bir meyve
  { tier: 'top', commonTags: ['stationery'], oddTags: ['fruit'] },
  // Kırtasiye içinde bir deniz canlısı
  { tier: 'top', commonTags: ['stationery'], oddTags: ['sea'] },
  // Kırtasiye içinde bir kuş
  { tier: 'top', commonTags: ['stationery'], oddTags: ['bird'] },
  // Kırtasiye içinde bir taşıt
  { tier: 'top', commonTags: ['stationery'], oddTags: ['vehicle'] },
  // Giysiler içinde bir meyve
  { tier: 'top', commonTags: ['clothing'], oddTags: ['fruit'] },
  // Giysiler içinde bir deniz canlısı
  { tier: 'top', commonTags: ['clothing'], oddTags: ['sea'] },
  // Giysiler içinde bir kuş
  { tier: 'top', commonTags: ['clothing'], oddTags: ['bird'] },
  // Giysiler içinde bir müzik aleti
  { tier: 'top', commonTags: ['clothing'], oddTags: ['music'] },
  // Müzik aletleri içinde bir meyve
  { tier: 'top', commonTags: ['music'], oddTags: ['fruit'] },
  // Müzik aletleri içinde bir deniz canlısı
  { tier: 'top', commonTags: ['music'], oddTags: ['sea'] },
  // Müzik aletleri içinde bir taşıt
  { tier: 'top', commonTags: ['music'], oddTags: ['vehicle'] },
  // Müzik aletleri içinde bir giysi
  { tier: 'top', commonTags: ['music'], oddTags: ['clothing'] },

  // --- d3: Yakın kategoriler ---
  // Meyveler içinde bir sebze
  { tier: 'mid', commonTags: ['fruit'], oddTags: ['vegetable'] },
  // Sebzeler içinde bir meyve
  { tier: 'mid', commonTags: ['vegetable'], oddTags: ['fruit'] },
  // Deniz canlıları içinde bir kara hayvanı
  { tier: 'mid', commonTags: ['sea'], oddTags: ['land'] },
  // Deniz canlıları içinde uçan bir kuş
  { tier: 'mid', commonTags: ['sea'], oddTags: ['flying'] },
  // Kuşlar içinde bir deniz canlısı (penguen hariç)
  { tier: 'mid', commonTags: ['flying'], oddTags: ['sea'] },
  // Kara hayvanları içinde bir deniz canlısı
  { tier: 'mid', commonTags: ['land'], oddTags: ['sea'] },

  // --- d4-5: Aynı üst sınıf içinde alt özellik ---
  // Uçan kuşlar içinde uçamayan kuş (üst sınıf: bird)
  { tier: 'sub', superTag: 'bird', commonTags: ['bird', 'flying'], oddTags: ['bird', 'flightless'] },
  // Kara taşıtları içinde hava taşıtı (üst sınıf: vehicle)
  { tier: 'sub', superTag: 'vehicle', commonTags: ['vehicle', 'land_vehicle'], oddTags: ['vehicle', 'air_vehicle'] },
  // Kara taşıtları içinde deniz taşıtı (üst sınıf: vehicle)
  { tier: 'sub', superTag: 'vehicle', commonTags: ['vehicle', 'land_vehicle'], oddTags: ['vehicle', 'water_vehicle'] },
  // Okuma-yazma kırtasiyesi içinde kesici alet (üst sınıf: stationery)
  { tier: 'sub', superTag: 'stationery', commonTags: ['stationery', 'writing_reading'], oddTags: ['stationery', 'cutting'] },
  // Okuma-yazma kırtasiyesi içinde tutturucu alet (üst sınıf: stationery)
  { tier: 'sub', superTag: 'stationery', commonTags: ['stationery', 'writing_reading'], oddTags: ['stationery', 'fastening'] },
  // Gövde giysisi içinde ayakkabı (üst sınıf: clothing)
  { tier: 'sub', superTag: 'clothing', commonTags: ['clothing', 'body_clothing'], oddTags: ['clothing', 'footwear'] },
  // Vahşi kara hayvanları içinde çiftlik hayvanı (üst sınıf: animal)
  { tier: 'sub', superTag: 'animal', commonTags: ['animal', 'land', 'wild'], oddTags: ['animal', 'land', 'farm'] },
  // Meyveler içinde sebze (üst sınıf: food)
  { tier: 'sub', superTag: 'food', commonTags: ['food', 'fruit'], oddTags: ['food', 'vegetable'] },
  // Sebzeler içinde meyve (üst sınıf: food)
  { tier: 'sub', superTag: 'food', commonTags: ['food', 'vegetable'], oddTags: ['food', 'fruit'] },
];
