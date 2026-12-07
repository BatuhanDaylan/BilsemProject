import { pickSkill, newProfile, update } from '../adaptive';
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_SKILLS, categoryOf, isCategory } from '../categories';
import { nextQuestion } from '../next';
import { mulberry32 } from '../random';
import { PROCEDURAL_SKILLS, SKILLS } from '../types';

test('her beceri tam bir kategoride; her kategorinin etiketi ve becerisi var', () => {
  const all = CATEGORIES.flatMap((c) => CATEGORY_SKILLS[c]);
  expect([...all].sort()).toEqual([...SKILLS].sort());
  expect(new Set(all).size).toBe(all.length);
  for (const c of CATEGORIES) {
    expect(CATEGORY_LABELS[c]).toBeTruthy();
    expect(CATEGORY_SKILLS[c].length).toBeGreaterThan(0);
  }
  for (const s of SKILLS) expect(CATEGORY_SKILLS[categoryOf(s)]).toContain(s);
  expect(isCategory('spatial')).toBe(true);
  expect(isCategory('nope')).toBe(false);
});

test('kategori verilince yalnızca o kategoriden beceri seçilir', () => {
  const rng = mulberry32(5);
  let p = newProfile();
  for (let i = 0; i < 300; i++) {
    const s = pickSkill(p, rng, undefined, PROCEDURAL_SKILLS, 'spatial');
    expect(categoryOf(s)).toBe('spatial');
    p = update(p, s, 3, rng() < 0.5);
  }
});

test('kategori uygun beceri içermiyorsa (banka boşken yalnız sözel değil) yok sayılmaz, tüm havuz kullanılır', () => {
  const rng = mulberry32(6);
  const s = pickSkill(newProfile(), rng, undefined, ['pattern'], 'spatial');
  expect(s).toBe('pattern');
});

test('karışık çalışmada kategoriler dengeli: 4 becerili uzamsal, 1 becerili matrisin katlarını almaz', () => {
  const rng = mulberry32(11);
  let p = newProfile();
  // Soğuk başlangıcı geç: her beceri aynı yetenekte, yeterince denenmiş.
  for (const s of PROCEDURAL_SKILLS) for (let i = 0; i < 3; i++) p = update(p, s, 2, true);
  for (const s of PROCEDURAL_SKILLS) p = { ...p, [s]: { ...p[s], ability: 3 } };
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<string, number>;
  const N = 7000;
  for (let i = 0; i < N; i++) counts[categoryOf(pickSkill(p, rng, undefined, PROCEDURAL_SKILLS))]++;
  for (const c of CATEGORIES) expect(counts[c] / N).toBeGreaterThan(0.1); // eşit pay ≈ 0,143
  expect(counts.spatial / counts.matrix).toBeLessThan(1.3);
});

test('nextQuestion kategori ve seviye birlikte', () => {
  const rng = mulberry32(9);
  for (let i = 0; i < 50; i++) {
    const q = nextQuestion(rng, newProfile(), [], [], undefined, 4, 'completion');
    expect(categoryOf(q.skill)).toBe('completion');
    expect(q.difficulty).toBe(4);
  }
});
