import { buildExam, EXAM_SECONDS, remainingSeconds } from '../exam';
import { mulberry32 } from '../random';
import type { BankQuestion } from '../bank';
import { CATEGORIES, CATEGORY_SKILLS, categoryOf } from '../categories';

const START = 1_700_000_000_000;

describe('remainingSeconds', () => {
  test('başlangıçta tam süreyi döndürür', () => {
    expect(remainingSeconds(START, START, EXAM_SECONDS)).toBe(EXAM_SECONDS);
  });

  test('61.9 saniye sonra tam saniyeyi aşağı yuvarlar', () => {
    expect(remainingSeconds(START, START + 61_900, EXAM_SECONDS)).toBe(EXAM_SECONDS - 61);
  });

  test('arka planda 10 dakika geçince 600 saniye düşer', () => {
    expect(remainingSeconds(START, START + 10 * 60 * 1000, EXAM_SECONDS)).toBe(EXAM_SECONDS - 600);
  });

  test('süre dolunca ve aşılınca 0 döndürür, negatif olmaz', () => {
    expect(remainingSeconds(START, START + EXAM_SECONDS * 1000, EXAM_SECONDS)).toBe(0);
    expect(remainingSeconds(START, START + (EXAM_SECONDS + 300) * 1000, EXAM_SECONDS)).toBe(0);
  });

  test('saat geriye giderse toplam süreyi aşmaz', () => {
    expect(remainingSeconds(START, START - 500, EXAM_SECONDS)).toBe(EXAM_SECONDS);
    expect(remainingSeconds(START, START - 5 * 60 * 1000, EXAM_SECONDS)).toBe(EXAM_SECONDS);
  });
});

describe('buildExam', () => {
  const bank: BankQuestion[] = Array.from({ length: 10 }, (_, i) => ({
    id: `q${i}`,
    skill: 'verbal',
    difficulty: (i % 5) + 1,
    instruction: 'Hangisi farklı?',
    content: `Soru ${i}`,
    options: ['a', 'b', 'c', 'd'],
    answerIndex: 0,
    explanation: 'test',
  }));

  test.each([
    ['banka yok', [] as BankQuestion[]],
    ['banka dolu', bank],
  ])('%s: her kategoriden 8 soru (3 kolay, 2 orta, 3 zor), toplam 40', (_, b) => {
    const qs = buildExam(mulberry32(3), b);
    expect(qs).toHaveLength(CATEGORIES.length * 8);
    for (const cat of CATEGORIES) {
      const ds = qs.filter((q) => categoryOf(q.skill) === cat).map((q) => q.difficulty).sort();
      expect(ds).toHaveLength(8);
      expect(ds.filter((d) => d <= 2)).toHaveLength(3);
      expect(ds.filter((d) => d === 3)).toHaveLength(2);
      expect(ds.filter((d) => d >= 4)).toHaveLength(3);
    }
  });

  test('kategori içinde beceriler dönüşür; sözel yalnızca banka doluyken', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const without = buildExam(mulberry32(seed));
      expect(without.some((q) => q.skill === 'verbal')).toBe(false);
      for (const cat of CATEGORIES) {
        const skills = new Set(without.filter((q) => categoryOf(q.skill) === cat).map((q) => q.skill));
        expect(skills.size).toBe(CATEGORY_SKILLS[cat].filter((s) => s !== 'verbal').length);
      }
      const withBank = buildExam(mulberry32(seed), bank);
      const verbal = withBank.filter((q) => q.skill === 'verbal');
      const n = CATEGORY_SKILLS.verbalNumeric.length;
      expect(verbal.length).toBeGreaterThanOrEqual(Math.floor(8 / n));
      expect(verbal.length).toBeLessThanOrEqual(Math.ceil(8 / n));
      expect(new Set(verbal.map((q) => q.id)).size).toBe(verbal.length);
    }
  });
});
