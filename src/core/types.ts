export type Skill = 'pattern' | 'matrix' | 'number' | 'memory' | 'mirror' | 'rotation' | 'analogy' | 'cipher' | 'assemble' | 'cubes' | 'verbal';

export const SKILLS: Skill[] = ['pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'analogy', 'cipher', 'assemble', 'cubes', 'verbal'];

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
  assemble: 'Parçaları Birleştir',
  cubes: 'Küp Sayma',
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

/** 3×3 çift kurallı matris hücresi: belirli bir köşeye kümelenmiş noktalar (0: sağ-üst, saat yönü). */
export type Corner = 0 | 1 | 2 | 3;
export type DotCluster = { count: number; corner: Corner; color: ColorKey };

/** Sıralı parça eksiltme şekli: rows satır × 2 üçgenlik iki renkli dikey mozaik (çift=sol, tek=sağ). */
export type PartStrip = { rows: number; colors: [ColorKey, ColorKey]; visible: number[] };

/** Yüksek zorluk ayna sorusu için çok katmanlı asimetrik bileşik şekil. */
export type AsymmetricPiece = 'rightTri' | 'step' | 'flag' | 'bevel';
export type CompoundLayer = { piece: AsymmetricPiece; color: ColorKey; flipX: boolean; flipY: boolean };
export type CompoundShape = { layers: CompoundLayer[] };

/** Görsel bellek sorusunda n×n ızgarada boyalı hücrelerin indeksleri (sıralı). */
export type Grid = { size: number; lit: number[] };

/** Parçaları birleştir sorusunda size×size renkli hücre ızgarası (satır satır). */
export type AssembleGrid = { size: number; cells: (ColorKey | null)[] };

/** Şifreleme anahtarı girişi: bir şekil → 1-9 arası benzersiz rakam. */
export type CipherEntry = { figure: Figure; digit: number };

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
  | { type: 'dotMatrix'; cells: (DotCluster | null)[] }
  | { type: 'partSequence'; items: (PartStrip | null)[] }
  | { type: 'compoundShape'; shape: CompoundShape; mirrorLine?: boolean }
  | { type: 'assemble'; pieces: AssembleGrid[]; allowRotation: boolean }
  | { type: 'cubes'; heights: number[][] };

export type Choice =
  | { type: 'figure'; figure: Figure }
  | { type: 'figures'; figures: Figure[] }
  | { type: 'number'; value: number }
  | { type: 'grid'; grid: Grid }
  | { type: 'text'; value: string }
  | { type: 'dotCluster'; cluster: DotCluster }
  | { type: 'partStrip'; strip: PartStrip }
  | { type: 'compoundShape'; shape: CompoundShape }
  | { type: 'assembleGrid'; grid: AssembleGrid };

export type Question = {
  id: string;
  skill: Skill;
  difficulty: number; // 1-5
  prompt: string;
  stimulus: Stimulus;
  options: Choice[];
  answerIndex: number;
};

export type Rng = () => number;
