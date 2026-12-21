import { generateQuestion } from '../generators';
import { newProfile } from '../adaptive';
import { nextQuestion, reachableVariants } from '../next';
import { mulberry32 } from '../random';
import { variantKey, type VariantStats } from '../variantStats';
import { READY_ONLY_VARIANTS, VARIANTS } from '../variants';
import type { Skill } from '../types';

// Etiket, uyarandan bağımsız çıkarılabildiği yerde uyaranla tutarlı mı (üretecin iç verisine bakmadan).
test.each([1, 2, 3, 4, 5])('etiketler uyaranla tutarlı (zorluk %i)', (d) => {
  for (let seed = 1; seed <= 100; seed++) {
    const rng = mulberry32(seed);
    const top = generateQuestion(rng, 'topview', d);
    if (top.stimulus.type === 'cubes' && top.stimulus.view) expect(top.variant).toBe(top.stimulus.view);
    const count = generateQuestion(rng, 'count', d);
    if (count.stimulus.type === 'count') expect(count.variant).toBe(count.stimulus.target);
    if (count.stimulus.type === 'countObjects') expect(count.variant).toBe('objects');
    const hidden = generateQuestion(rng, 'hidden', d);
    if (hidden.stimulus.type === 'hidden') expect(hidden.variant).toBe(/^[0-9]+$/.test(hidden.stimulus.code) ? 'digits' : 'mixed');
    const shadow = generateQuestion(rng, 'shadow', d);
    if (shadow.stimulus.type === 'shadow') expect(shadow.variant).toBe(shadow.stimulus.mirrored ? 'mirrored' : 'direct');
  }
});

test('pekiştirme: zayıf tip, tipsiz seçime göre belirgin daha sık gelir', () => {
  const skill = 'matrix';
  const d = 3;
  const ids = reachableVariants(skill, d);
  expect(ids.length).toBeGreaterThan(1);
  const weak = ids[ids.length - 1];
  // Tüm tipler yeterince denenmiş; biri çok zayıf.
  const stats: VariantStats = Object.fromEntries(
    ids.map((v) => [variantKey(skill, v), v === weak ? { attempts: 20, correct: 4 } : { attempts: 20, correct: 16 }]),
  );
  const count = (withStats: boolean) => {
    const rng = mulberry32(42);
    let n = 0;
    for (let i = 0; i < 400; i++)
      if (nextQuestion(rng, newProfile(), [], [], skill, d, undefined, withStats ? stats : undefined).variant === weak) n++;
    return n / 400;
  };
  const base = count(false);
  const focused = count(true);
  // Odak beceri soruların ~%70'inde seçilir; onların ~%60'ında zayıf tip hedeflenir → beklenen ≈ 0,7×(0,6+0,4×doğal pay).
  expect(focused).toBeGreaterThan(0.45);
  expect(focused).toBeGreaterThan(base * 2);
});

test('her prosedürel becerinin kayıtlı her tipi en az bir zorlukta üretilebilir (yalnız hazır sorudakiler hariç)', () => {
  for (const [skill, vs] of Object.entries(VARIANTS)) {
    if (skill === 'verbal') continue;
    const readyOnly = READY_ONLY_VARIANTS[skill as Skill] ?? {};
    const seen = new Set([1, 2, 3, 4, 5].flatMap((d) => reachableVariants(skill as never, d)));
    for (const v of Object.keys(vs)) {
      // Üreteç bir tipi kazanınca READY_ONLY_VARIANTS'tan çıkarılmalı: ikisi birden doğru olamaz.
      expect(`${skill}:${v}:${seen.has(v)}`).toBe(`${skill}:${v}:${!(v in readyOnly)}`);
    }
  }
});
