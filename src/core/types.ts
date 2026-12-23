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
/** `image`: emojinin yerine çizilecek resim anahtarı (`pictures.ts`); `name`: karakterin altında yazan isim. */
export type EmojiItem = { emoji: string; label: string; image?: string; name?: string };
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
export type StackedShape = { points: PuzzlePoint[]; color: ColorKey };
export type TabKind = 'round' | 'square' | 'triangle';
/** null: düz kenar. */
export type TabEdge = { kind: TabKind; out: boolean } | null;
/** Üst, sağ, alt, sol. */
export type TabPiece = [TabEdge, TabEdge, TabEdge, TabEdge];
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
/** İzometrik görünümde küp konumu: r sola-öne, c sağa-öne, z yukarı. */
export type CubeAt = readonly [r: number, c: number, z: number];
/** Bir köşesinden bakılan küpün görünen üç yüzü. */
export type ColorCube = { top: CubeFaceColor; left: CubeFaceColor; right: CubeFaceColor };
export type SolidKind = 'cube' | 'cylinder' | 'cone' | 'pyramid';
export type BoardItem = { solid: SolidKind; color: ColorKey } | { picture: EmojiItem };
export type CubeNetFace = { color: CubeFaceColor; symbol: CubeFaceSymbol };
export type CubeNetCell = { row: number; col: number; face: CubeNetFace };
/** Yön takibi: ok yönü, işaretçi biçimi, tekrarlı adım ve yön değiştirme komutu. */
export type PathDir = 'up' | 'right' | 'down' | 'left';
export type PathMarker = 'circle' | 'star';
export type PathStep = { dir: PathDir; count: number };
export type PathTurnCommand = 'forward' | 'turnRight' | 'turnLeft';
export type ShapeNumberPoly = 'triangle' | 'square' | 'pentagon' | 'hexagon';

/** Vektör resim kitaplığı (100×100 alan): kırpılabilir ve gölgeye çevrilebilir temel şekiller. */
export type VectorShape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill: string; rotate?: number }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; rotate?: number }
  | { kind: 'polygon'; points: [number, number][]; fill: string; rotate?: number };

export type VectorPicture = {
  id: string;
  label: string;
  bg?: string;
  shapes: VectorShape[];
};

export type PictureCrop = { x: number; y: number; size: number };
/** Yapboz kenarı: 0 düz kenar, 1 dışa çıkıntı (kulak), -1 içe girinti (yuva). */
export type JigsawEdge = -1 | 0 | 1;
export type JigsawEdges = [top: JigsawEdge, right: JigsawEdge, bottom: JigsawEdge, left: JigsawEdge];
export type JigsawTabs = {
  /** 3 satır × 2 iç dikey kenar (1: sağa çıkıntı, -1: sola çıkıntı). */
  v: [JigsawEdge, JigsawEdge][];
  /** 2 iç yatay kenar × 3 sütun (1: aşağı çıkıntı, -1: yukarı çıkıntı). */
  h: [JigsawEdge, JigsawEdge, JigsawEdge][];
};
export type PictureShapeTarget = 'triangle' | 'circle' | 'rect';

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
  // view: kuşbakışı/yandan görünüş sorusu · colors: 'r,c,z' → boyalı küp · box: tamamlanacak büyük küpün kenarı
  | { type: 'cubes'; heights: number[][]; view?: CubeView; colors?: Record<string, ColorKey>; box?: number }
  | { type: 'colorNet'; cells: { row: number; col: number; color: CubeFaceColor }[] }
  | { type: 'wallpaper'; size: number; cells: (EmojiItem | null)[] }
  | { type: 'jigsaw'; cols: number; pieces: (TabPiece | null)[]; color: ColorKey }
  | { type: 'outline'; shapes: StackedShape[] }
  | { type: 'board'; rows: number; cols: number; cells: (BoardItem | null)[] }
  | { type: 'cubeRoll'; size: number; path: number[]; cube: ColorCube }
  | { type: 'cubeBlock'; cubes: CubeAt[] }
  | { type: 'heightPlan'; heights: number[][] } // kuşbakışı plan: karede üst üste küp sayısı
  | { type: 'overlapAnalogy'; a: OverlapFigure; b: OverlapFigure; c: OverlapFigure }
  | { type: 'sliceMatrix'; cells: (SliceCircle | null)[] }
  | { type: 'emojiAnalogy'; a: EmojiItem; b: EmojiItem; c: EmojiItem }
  | { type: 'emojiSequence'; items: (EmojiItem | null)[] }
  /** Resimli sözel mantık sorusu: sahne + karakterler (isimli) + kavramlar; metin sesli okunur (1. sınıf okuyamaz). */
  | { type: 'story'; text: string; scene?: EmojiItem; cast: EmojiItem[]; things: EmojiItem[] }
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
  /** `after` varsa (kaybolan konum): ezberden sonra bu ızgara gösterilir, grid'den eksilen kutu sorulur. */
  | { type: 'spanMarked'; grid: Grid; memorizeMs: number; after?: Grid }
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
  | { type: 'constancyEmbedded'; cells: Cell[] }
  /** Resimli bellek: `after` varsa (eksik görsel) ezberden sonra bu liste gösterilir. */
  | { type: 'memoryItems'; items: EmojiItem[]; memorizeMs: number; after?: EmojiItem[] }
  | { type: 'memorySequence'; items: EmojiItem[]; memorizeMs: number }
  | { type: 'memoryPairs'; pairs: [EmojiItem, EmojiItem][]; query: EmojiItem; memorizeMs: number }
  | { type: 'gridSequence'; items: (Grid | null)[] }
  | { type: 'gridAnalogy'; a: Grid; b: Grid; c: Grid }
  | {
      type: 'countObjects';
      target: EmojiItem;
      rows: number;
      cols: number;
      cells: { item: EmojiItem; dx: number; dy: number }[];
    }
  | {
      type: 'hiddenPaint';
      target: EmojiItem;
      rows: number;
      cols: number;
      cells: EmojiItem[];
    }
  | {
      type: 'hiddenLetterFilter';
      targetShape: ShapeKind;
      color: ColorKey;
      items: { shape: ShapeKind; letter: string }[];
    }
  | {
      type: 'hiddenPictureKey';
      key: { item: EmojiItem; letter: string }[];
      query: EmojiItem[];
    }
  | {
      type: 'hiddenArrowWalk';
      size: number;
      letters: string[];
      start: number;
      steps: PathDir[];
    }
  | {
      type: 'differenceWhere';
      rows: number;
      cols: number;
      left: (EmojiItem | null)[];
      right: (EmojiItem | null)[];
    }
  | { type: 'ornament'; items: Figure[] }
  | {
      type: 'rotationWheel';
      slices: EmojiItem[];
      direction: 'cw' | 'ccw';
      steps: number;
    }
  | { type: 'rotationTray'; items: EmojiItem[] }
  | { type: 'objectTransform'; item: EmojiItem; mirrorLine?: boolean }
  | { type: 'scrambledPicture'; picture: VectorPicture; order: [number, number, number, number] }
  | { type: 'missingPart'; picture: VectorPicture; hole: PictureCrop }
  | { type: 'pictureJigsaw'; picture: VectorPicture; missingCell: number; tabs: JigsawTabs }
  | {
      type: 'piecePlace';
      picture: VectorPicture;
      holes: [number, number, number, number];
      pieceCrop: PictureCrop;
    }
  | { type: 'vectorShadow'; picture: VectorPicture }
  | { type: 'vectorShadowGroup'; pictures: [VectorPicture, VectorPicture, VectorPicture] }
  | { type: 'pictureShapes'; picture: VectorPicture; target: PictureShapeTarget }
  | { type: 'rotationSlide'; size: number; lit: number[]; color: ColorKey; arrows: PathDir[] }
  | { type: 'cipherSwap'; examples: { from: Figure[]; to: Figure[] }[]; query: Figure[] }
  | {
      type: 'cipherMultiStep';
      step1: CipherEntry[];
      step2: { digit: number; figure: Figure }[];
      query: Figure[];
    };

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
  | { type: 'colorCube'; cube: ColorCube }
  | { type: 'tiles'; tiles: EmojiItem[] }
  | { type: 'tabPiece'; edges: TabPiece; color: ColorKey }
  | { type: 'pieceSet'; pieces: PuzzlePoint[][] }
  | { type: 'silhouette'; shapes: PuzzlePoint[][] }
  | { type: 'boardPlan'; rows: number; cols: number; cells: (BoardItem | null)[] }
  | { type: 'cubeBlock'; cubes: CubeAt[] }
  | { type: 'cubes'; heights: number[][] }
  | { type: 'heightPlan'; heights: number[][] }
  | { type: 'pathCell'; size: number; cell: number; marker: PathMarker; color: ColorKey }
  | { type: 'emojiSequence'; items: EmojiItem[] }
  | { type: 'rotatedLetter'; letter: string; rotation: Rotation; mirrored: boolean; color: ColorKey }
  | { type: 'ornament'; items: Figure[] }
  | { type: 'tray'; items: EmojiItem[] }
  | { type: 'transformedEmoji'; item: EmojiItem; rotation: Rotation; flipX: boolean; flipY: boolean }
  | { type: 'vectorPicture'; picture: VectorPicture }
  | { type: 'pictureCrop'; picture: VectorPicture; crop: PictureCrop }
  | { type: 'jigsawPiece'; picture: VectorPicture; cell: number; edges: JigsawEdges }
  | { type: 'vectorShadowGroup'; pictures: [VectorPicture, VectorPicture, VectorPicture] }
  | { type: 'colorGrid'; grid: Grid; color: ColorKey };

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
