export type Skill =
  | 'pattern'
  | 'matrix'
  | 'number'
  | 'memory'
  | 'mirror'
  | 'rotation'
  | 'analogy'
  | 'cipher'
  | 'subgrid'
  | 'complete'
  | 'odd'
  | 'shadow'
  | 'assemble'
  | 'cubes'
  | 'relation'
  | 'balance'
  | 'fold'
  | 'closure'
  | 'puzzle'
  | 'hidden'
  | 'count'
  | 'topview'
  | 'span'
  | 'difference'
  | 'constancy'
  | 'negative'
  | 'cubenet'
  | 'path'
  | 'verbal';

export const SKILLS: Skill[] = [
  'pattern',
  'matrix',
  'number',
  'memory',
  'mirror',
  'rotation',
  'analogy',
  'cipher',
  'subgrid',
  'complete',
  'odd',
  'shadow',
  'assemble',
  'cubes',
  'relation',
  'balance',
  'fold',
  'closure',
  'puzzle',
  'hidden',
  'count',
  'topview',
  'span',
  'difference',
  'constancy',
  'negative',
  'cubenet',
  'path',
  'verbal',
];

/** Prosedürel üretilmeyen, onaylı soru bankasından gelen beceriler (bkz. bank.ts). */
export const BANK_SKILLS = ['verbal'] as const satisfies readonly Skill[];
export type BankSkill = (typeof BANK_SKILLS)[number];
export type ProceduralSkill = Exclude<Skill, BankSkill>;
export const PROCEDURAL_SKILLS = SKILLS.filter((s): s is ProceduralSkill => !(BANK_SKILLS as readonly Skill[]).includes(s));

export const SKILL_LABELS: Record<Skill, string> = {
  pattern: 'Şekil Örüntüsü',
  matrix: 'Matris Tamamlama',
  number: 'Sayı Örüntüsü',
  memory: 'Görsel Bellek',
  mirror: 'Ayna Simetrisi',
  rotation: 'Zihinsel Döndürme',
  analogy: 'Görsel Benzeşim',
  cipher: 'Şifreleme',
  subgrid: 'Desen Tarama',
  complete: 'Kareyi Tamamla',
  odd: 'Farklı Olanı Bul',
  shadow: 'Gölge Eşleştirme',
  assemble: 'Parçaları Birleştir',
  cubes: 'Küp Sayma',
  relation: 'İlişkilendirme',
  balance: 'Figürsel Eşitlik',
  fold: 'Kağıt Katlama',
  closure: 'Görsel Tamamlama',
  puzzle: 'Yapboz',
  hidden: 'Gizli Şifre',
  count: 'Şekil Sayma',
  topview: 'Kuşbakışı',
  span: 'Konum Hafızası',
  difference: 'Fark Bulma',
  constancy: 'Biçim Sabitliği',
  negative: 'Negatif Şekil',
  cubenet: 'Küp Açınımı',
  path: 'Yön Takibi',
  verbal: 'Sözel Akıl Yürütme',
};

export type ShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'diamond'
  | 'arrow'
  | 'pentagon'
  | 'hexagon'
  | 'stepArrow';
export type ColorKey = 'red' | 'blue' | 'green' | 'orange' | 'purple';
export type Rotation = 0 | 90 | 180 | 270;

export type Figure = { shape: ShapeKind; color: ColorKey; rotation: Rotation; strokeColor?: ColorKey };

/** İki kesişen özdeş çokgen: simetrik fark veya kesişim bölgesi boyalı. */
export type OverlapPolygon = 'diamond' | 'rect' | 'hexagon' | 'pentagon';
export type OverlapFill = 'diff' | 'intersect';
export type OverlapFigure = { shape: OverlapPolygon; color: ColorKey; fill: OverlapFill };

/** 3×3 dilimli daire OR matrisi hücresi: k dilimli daire ve bitmask. */
export type SliceCircle = { slices: 4 | 6; mask: number; color: ColorKey };

/** 3×3 çift kurallı matris hücresi: belirli bir köşeye kümelenmiş noktalar (0: sağ-üst, saat yönü). */
export type Corner = 0 | 1 | 2 | 3;
export type DotCluster = { count: number; corner: Corner; color: ColorKey };

/** Sıralı parça eksiltme şekli: rows satır × 2 üçgenlik iki renkli dikey mozaik (çift=sol, tek=sağ). */
export type PartStrip = { rows: number; colors: [ColorKey, ColorKey]; visible: number[] };

/** Yüksek zorluk ayna sorusu için çok katmanlı asimetrik bileşik şekil. */
export type AsymmetricPiece = 'rightTri' | 'step' | 'flag' | 'bevel';
export type CompoundLayer = { piece: AsymmetricPiece; color: ColorKey; flipX: boolean; flipY: boolean };
export type CompoundShape = { layers: CompoundLayer[] };

/** Farklı olanı bul: geometrik + kiral şekil öğesi. */
export type OddShapeKind = ShapeKind | 'flag' | 'fBlock' | 'lBlock';
export type OddItem = {
  shape: OddShapeKind;
  color: ColorKey;
  rotation: Rotation;
  mirrored: boolean;
  dots: number; // 0 = noktasız, 1..6 = iç nokta sayısı
  innerShape?: ShapeKind; // varsa içteki küçük şekil
  hollow?: boolean; // true = içi boş (yalnızca renkli kenar)
};

/** Gölge eşleştirme: parametrik parçalardan oluşan bileşik figür ve silüet parçaları. */
export type ShadowTheme = 'robot' | 'house' | 'vehicle';
export type ShadowSilhouettePart =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rx?: number }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'polygon'; points: [number, number][] };
export type ShadowPart = ShadowSilhouettePart & { color: ColorKey };
export type ShadowDetail =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string };
export type ShadowFigure = {
  theme: ShadowTheme;
  parts: ShadowPart[];
  details: ShadowDetail[];
};

/** Görsel bellek sorusunda n×n ızgarada boyalı hücrelerin indeksleri (sıralı). */
export type Grid = { size: number; lit: number[] };

/** Parçaları birleştir sorusunda size×size renkli hücre ızgarası (satır satır). */
export type AssembleGrid = { size: number; cells: (ColorKey | null)[] };

/** Şifreleme anahtarı girişi: bir şekil → 1-9 arası benzersiz rakam. */
export type CipherEntry = { figure: Figure; digit: number };

/** Desen Tarama: büyük renkli ızgara hücresi ve 2×2 alt-desen parçası. */
export type SubgridSymbol = 'dot' | 'triangle' | 'diamond' | 'star4' | 'star5';
export type SubgridColor = ColorKey | 'pink' | 'navy' | 'brown';
export type SubgridCell = { color: SubgridColor; symbol?: SubgridSymbol };
export type SubgridPatch = [SubgridCell, SubgridCell, SubgridCell, SubgridCell];

/** Kareyi Tamamla: konum normalize edilmiş (minR=0, minC=0) satır×sütun birim kare parçası. */
export type CompletePiece = { rows: number; cols: number; cells: number[]; color: ColorKey };

/** İlişkilendirme, olay sıralama ve resimli farklı olanı bul öğesi. */
export type EmojiItem = { emoji: string; label: string };
/** Figürsel Eşitlik: dengedeki bir terazi (sol ve sağ kefedeki şekiller). */
export type BalanceScale = { left: Figure[]; right: Figure[] };

/** Kağıt Katlama: katlama adımı ve açılmış kağıttaki delikler. */
export type FoldStep =
  | 'leftToRight'
  | 'rightToLeft'
  | 'topToBottom'
  | 'bottomToTop'
  | 'diagMainToBL'
  | 'diagMainToTR'
  | 'diagAntiToBR'
  | 'diagAntiToTL';
export type FoldPaper = { size: number; holes: number[]; cuts?: number[]; activeFold?: FoldStep };
/** Görsel tamamlama: kısmen beyaz maskeyle örtülü parametrik figür. */
export type ClosureTheme = 'owl' | 'robot' | 'fish';
export type ClosureTop = 'a' | 'b' | 'c';
export type ClosureEyes = 'open' | 'closed' | 'glasses';
export type ClosurePattern = 'plain' | 'stripes' | 'dots' | 'diamond';
export type ClosureExtra = 'a' | 'b' | 'c';
export type ClosureFigure = {
  theme: ClosureTheme;
  color: ColorKey;
  top: ClosureTop;
  eyes: ClosureEyes;
  pattern: ClosurePattern;
  extra: ClosureExtra;
};
export type ClosureMaskRect = { x: number; y: number; w: number; h: number };

/** Yapboz: düz kesimlerle bölünmüş poligon parçalar. */
export type PuzzlePoint = [number, number];
export type PuzzlePiece = { points: PuzzlePoint[]; color: ColorKey };
/** Gizli Şifre: üstüne yarı saydam dalgalı şerit ve lekeler çizilen şifre dizgesi. */
export type HiddenBand = {
  y: number;
  amp: number;
  phase: number;
  strokeWidth: number;
  color: ColorKey;
  opacity: number;
};
export type HiddenBlob = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle: number;
  color: ColorKey;
  opacity: number;
};
export type HiddenGlyph = {
  char: string;
  angle: number;
  dy: number;
};

/** Şekil Sayma: çizgi parçalarından oluşan geometrik şekil (kare veya üçgen sayımı). */
export type CountTarget = 'square' | 'triangle';
export type CountSegment = { x1: number; y1: number; x2: number; y2: number };

/** Kuşbakışı: yapıya yukarıdan mı yandan mı bakılıyor (seçenekler ızgara). */
export type CubeView = 'top' | 'side';
/** Fark bulma hücresi: boş (null) ya da küçük şekil; scale 1 normal, 0.7 küçük. */
export type DiffCell = { shape: ShapeKind; color: ColorKey; rotation: Rotation; scale: number } | null;
/** Biçim sabitliği: [satır, sütun] kare hücreleri. */
export type Cell = [number, number];
/** Küp açınımı: 6 renk × 6 sembol yüzleri (rengi tek ayırt edici yapmaz). */
export type CubeFaceColor = ColorKey | 'gray';
export type CubeFaceSymbol = 'star' | 'circle' | 'triangle' | 'square' | 'plus' | 'heart';
export type CubeNetFace = { color: CubeFaceColor; symbol: CubeFaceSymbol };
export type CubeNetCell = { row: number; col: number; face: CubeNetFace };
/** Yön takibi: ok yönü, işaretçi biçimi, tekrarlı adım ve yön değiştirme komutu. */
export type PathDir = 'up' | 'right' | 'down' | 'left';
export type PathMarker = 'circle' | 'star';
export type PathStep = { dir: PathDir; count: number };
export type PathTurnCommand = 'forward' | 'turnRight' | 'turnLeft';
export type ShapeNumberPoly = 'triangle' | 'square' | 'pentagon' | 'hexagon';

/** Hazır (paketten gelen) soru görseli: Supabase Storage'daki dosya adı ve piksel boyutu (yerleşim oranı için). */
export type ReadyImage = { file: string; w: number; h: number };

export type Stimulus =
  | { type: 'sequence'; items: (Figure | null)[] }
  | { type: 'matrix'; cells: (Figure | null)[] } // 9 hücre, satır satır
  | { type: 'gridMatrix'; cells: (Grid | null)[] } // 9 hücre (3×3), her hücre küçük ızgara
  | { type: 'numbers'; items: (number | null)[] }
  | { type: 'memory'; grid: Grid; memorizeMs: number }
  | { type: 'shape'; grid: Grid; mirrorLine?: boolean } // ayna/döndürme: tek şekil
  | { type: 'analogy'; a: Figure; b: Figure; c: Figure } // A → B :: C → ?
  | {
      type: 'cipher';
      key: CipherEntry[];
      matchColor: boolean;
      query: { kind: 'figures'; figures: Figure[] } | { kind: 'number'; value: number };
    }
  | { type: 'text'; text: string } // sözel: soru bankasından
  // Hazır görselli soru (src/core/ready.ts). study varsa önce ezber görseli süreli gösterilir, sonra soru görseli.
  // note: resimden çıkarılan yönerge (uygulama yazar ve okur).
  | {
      type: 'image';
      image: ReadyImage | null;
      note: string | null;
      study: { image: ReadyImage; prompt: string } | null;
      memorizeMs?: number;
    }
  | { type: 'dotMatrix'; cells: (DotCluster | null)[] }
  | { type: 'partSequence'; items: (PartStrip | null)[] }
  | { type: 'compoundShape'; shape: CompoundShape; mirrorLine?: boolean }
  | { type: 'subgrid'; size: number; cells: SubgridCell[] }
  | { type: 'complete'; size: number; filled: number[]; color: ColorKey }
  | { type: 'odd' }
  | { type: 'shadow'; parts: ShadowSilhouettePart[]; mirrored?: boolean }
  | { type: 'assemble'; pieces: AssembleGrid[]; allowRotation: boolean }
  | { type: 'cubes'; heights: number[][]; view?: CubeView } // view: kuşbakışı/yandan görünüş sorusu
  | { type: 'overlapAnalogy'; a: OverlapFigure; b: OverlapFigure; c: OverlapFigure }
  | { type: 'sliceMatrix'; cells: (SliceCircle | null)[] }
  | { type: 'emojiAnalogy'; a: EmojiItem; b: EmojiItem; c: EmojiItem }
  | { type: 'emojiSequence'; items: (EmojiItem | null)[] }
  | { type: 'balance'; scales: BalanceScale[]; queryLeft: Figure[] }
  | { type: 'fold'; size: number; folds: FoldStep[]; punches: number[] }
  | { type: 'closure'; figure: ClosureFigure; masks: ClosureMaskRect[] }
  | { type: 'puzzle'; regions: PuzzlePoint[][]; targetIndex: number }
  | { type: 'hidden'; code: string; glyphs: HiddenGlyph[]; bands: HiddenBand[]; blobs: HiddenBlob[] }
  | { type: 'count'; target: CountTarget; width: number; height: number; segments: CountSegment[]; color: ColorKey }
  | { type: 'span'; size: number; order: number[]; memorizeMs: number } // order: hücre indeksleri yanma sırasıyla
  | { type: 'difference'; rows: number; cols: number; left: DiffCell[]; right: DiffCell[] }
  | { type: 'constancy'; cells: Cell[] }
  | { type: 'negative'; grid: Grid }
  | { type: 'cubeNet'; mode: 'valid' }
  | { type: 'cubeNet'; mode: 'opposite'; cells: CubeNetCell[]; targetIndex: number }
  | {
      type: 'path';
      size: number;
      start: number;
      steps: PathStep[];
      mode: 'arrows' | 'repeat' | 'reverse';
      marker: PathMarker;
      color: ColorKey;
    }
  | { type: 'countAnalogy'; a: Figure[]; b: Figure[]; c: Figure[] }
  | { type: 'fillAnalogy'; a: OddItem; b: OddItem; c: OddItem }
  | { type: 'numberTable'; cells: (number | null)[] }
  | { type: 'numberMachine'; examples: { input: number; output: number }[]; queryInput: number }
  | {
      type: 'shapeNumber';
      examples: { shape: ShapeNumberPoly; color: ColorKey; inside: number; result: number }[];
      query: { shape: ShapeNumberPoly; color: ColorKey; inside: number };
    }
  | { type: 'figurePairs'; examples: [Figure, Figure][] }
  | { type: 'balanceEquation'; equations: { left: Figure[]; total: number }[]; query: Figure[] }
  | {
      type: 'cipherTable';
      size: 3 | 4;
      cells: Figure[];
      example: { figure: Figure; code: number };
      query: Figure[];
    }
  | { type: 'spanMarked'; grid: Grid; memorizeMs: number }
  | {
      type: 'spanShapes';
      size: number;
      items: { cell: number; figure: Figure }[];
      targetIndex: number;
      memorizeMs: number;
    }
  | { type: 'spanSingle'; size: number; cell: number; marker: PathMarker; color: ColorKey; memorizeMs: number }
  | { type: 'pathRoute'; size: number; cells: number[]; color: ColorKey; marker: PathMarker }
  | {
      type: 'pathTurns';
      size: number;
      start: number;
      startDir: PathDir;
      commands: PathTurnCommand[];
      marker: PathMarker;
      color: ColorKey;
    }
  | { type: 'mirrorGrid'; grid: Grid; axis: 'diagMain' | 'diagAnti' | 'water' | 'double' }
  | { type: 'mirrorClock'; hour: number; minute: number }
  | { type: 'mirrorText'; text: string }
  | { type: 'mirrorSymmetric'; axis: 'vertical' | 'horizontal' }
  | { type: 'foldCut'; size: number; folds: FoldStep[]; cuts: number[] }
  | { type: 'foldTransparent'; size: number; fold: FoldStep; lit: number[] }
  | {
      type: 'jigsawSquare';
      piece: PuzzlePoint[];
      cut: PuzzlePoint[];
      side: 'left' | 'top';
      color: ColorKey;
    }
  | {
      type: 'patternedSquare';
      size: number;
      cells: (SubgridCell | null)[];
      missingTop: number;
      missingLeft: number;
    }
  | { type: 'twoPiecesSquare'; piece: CompletePiece; targetSize: number }
  | { type: 'subgridCountSeq'; target: Figure[]; items: Figure[]; perRow: number }
  | { type: 'subgridSameSeq'; items: Figure[] }
  | { type: 'negativeCutout'; size: number; cutout: number[]; color: ColorKey }
  | { type: 'negativeHalf'; grid: Grid; half: 'left' | 'right' | 'top' | 'bottom' }
  | { type: 'constancyEmbedded'; cells: Cell[] };

export type Choice =
  | { type: 'figure'; figure: Figure }
  | { type: 'figures'; figures: Figure[] }
  | { type: 'number'; value: number }
  | { type: 'grid'; grid: Grid }
  | { type: 'text'; value: string }
  | { type: 'image'; image: ReadyImage }
  | { type: 'dotCluster'; cluster: DotCluster }
  | { type: 'partStrip'; strip: PartStrip }
  | { type: 'compoundShape'; shape: CompoundShape }
  | { type: 'subgridPatch'; cells: SubgridPatch }
  | { type: 'completePiece'; piece: CompletePiece }
  | { type: 'oddItem'; item: OddItem }
  | { type: 'shadowFigure'; figure: ShadowFigure }
  | { type: 'assembleGrid'; grid: AssembleGrid }
  | { type: 'overlapFigure'; figure: OverlapFigure }
  | { type: 'sliceCircle'; circle: SliceCircle }
  | { type: 'emoji'; item: EmojiItem }
  | { type: 'balancePan'; items: Figure[] }
  | { type: 'foldPaper'; paper: FoldPaper }
  | { type: 'closureFigure'; figure: ClosureFigure }
  | { type: 'puzzlePiece'; piece: PuzzlePiece }
  | { type: 'spanGrid'; size: number; order: number[] }
  | { type: 'scaledShape'; cells: Cell[]; scale: number }
  | { type: 'cubeFace'; face: CubeNetFace }
  | { type: 'pathCell'; size: number; cell: number; marker: PathMarker; color: ColorKey };

export type Question = {
  id: string;
  skill: Skill;
  difficulty: number; // 1-5
  prompt: string;
  stimulus: Stimulus;
  options: Choice[];
  answerIndex: number;
  /** Alt başlık (skill) içindeki soru tipi; kimlik ve etiket `variants.ts`'te. Zayıf tipi pekiştirmek için. */
  variant: string;
};

export type Rng = () => number;
