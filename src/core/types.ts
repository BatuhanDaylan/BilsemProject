export type Skill = 'pattern' | 'matrix' | 'number' | 'memory';

export const SKILLS: Skill[] = ['pattern', 'matrix', 'number', 'memory'];

export const SKILL_LABELS: Record<Skill, string> = {
  pattern: 'Şekil Örüntüsü',
  matrix: 'Matris Tamamlama',
  number: 'Sayı Örüntüsü',
  memory: 'Görsel Bellek',
};

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'star' | 'diamond' | 'arrow';
export type ColorKey = 'red' | 'blue' | 'green' | 'orange' | 'purple';
export type Rotation = 0 | 90 | 180 | 270;

export type Figure = { shape: ShapeKind; color: ColorKey; rotation: Rotation };

/** Görsel bellek sorusunda n×n ızgarada boyalı hücrelerin indeksleri (sıralı). */
export type Grid = { size: number; lit: number[] };

export type Stimulus =
  | { type: 'sequence'; items: (Figure | null)[] }
  | { type: 'matrix'; cells: (Figure | null)[] } // 9 hücre, satır satır
  | { type: 'numbers'; items: (number | null)[] }
  | { type: 'memory'; grid: Grid; memorizeMs: number };

export type Choice =
  | { type: 'figure'; figure: Figure }
  | { type: 'number'; value: number }
  | { type: 'grid'; grid: Grid };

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
