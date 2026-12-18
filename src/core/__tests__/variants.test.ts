import { toQuestion, type BankQuestion } from '../bank';
import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import { PROCEDURAL_SKILLS, SKILLS } from '../types';
import { READY_ONLY_VARIANTS, VARIANT_RE, VARIANTS, variantLabel } from '../variants';

const LEVELS = [1, 2, 3, 4, 5] as const;
const SEEDS = 200;

describe('VARIANTS kaydı', () => {
  test('tüm beceriler kayıtlı, kimlikler VARIANT_RE uyumlu, etiketler boş değil', () => {
    for (const skill of SKILLS) {
      const entries = Object.entries(VARIANTS[skill]);
      expect(entries.length).toBeGreaterThan(0);
      for (const [id, label] of entries) {
        expect(VARIANT_RE.test(id)).toBe(true);
        expect(label.trim().length).toBeGreaterThan(0);
        expect(variantLabel(skill, id)).toBe(label);
      }
    }
    expect(variantLabel('pattern', undefined)).toBe('Genel');
    expect(variantLabel('pattern', 'bilinmeyen')).toBe('Genel');
  });

  test('banka sorusu (toQuestion) verbal için genel tipini taşır', () => {
    const sample: BankQuestion = {
      id: 'q1',
      skill: 'verbal',
      difficulty: 2,
      instruction: 'Hangisi farklı?',
      content: 'Elma, armut, havuç, muz',
      options: ['Elma', 'Armut', 'Havuç', 'Muz'],
      answerIndex: 2,
      explanation: 'Havuç sebzedir.',
    };
    const q = toQuestion(mulberry32(1), sample);
    expect(q.variant).toBe('genel');
    expect(VARIANT_RE.test(q.variant)).toBe(true);
    expect(q.variant in VARIANTS[q.skill]).toBe(true);
  });
});

describe('prosedürel üreteç tip etiketleri (200 tohum × 5 zorluk)', () => {
  test.each(PROCEDURAL_SKILLS)('%s: her soru kayıtlı geçerli tipte ve kayıtlı her tip üretiliyor', (skill) => {
    const registered = Object.keys(VARIANTS[skill]);
    const allowed = new Set(registered);
    const seen = new Set<string>();

    for (const d of LEVELS) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = generateQuestion(mulberry32(seed + d * 1000), skill, d);
        expect(VARIANT_RE.test(q.variant)).toBe(true);
        expect(allowed.has(q.variant)).toBe(true);
        seen.add(q.variant);
      }
    }

    // Yalnız hazır sorularda olan tipleri üreteç üretmez (READY_ONLY_VARIANTS).
    for (const id of registered.filter((v) => !(v in (READY_ONLY_VARIANTS[skill] ?? {})))) {
      expect(seen.has(id)).toBe(true);
    }
  });
});
