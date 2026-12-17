import {
  applyExamResult,
  buildExam,
  EXAM_COUNTS,
  EXAM_DENEME_COUNT,
  EXAM_LENGTH,
  examOutcome,
  examSeed,
  examStars,
  parseDeneme,
  reviewStatus,
  QUESTION_SECONDS,
  questionSeconds,
  remainingSeconds,
  sanitizeExamBest,
  type ExamItem,
} from '../exam';
import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import type { BankQuestion } from '../bank';
import { CATEGORIES, CATEGORY_SKILLS, categoryOf } from '../categories';

const START = 1_700_000_000_000;
const EXAM_SECONDS = 30 * 60;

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
  ])('%s: 20 soru, kategori payları tutar, her kategoride kolay/orta/zor, sıra kolaydan zora', (_, b) => {
    const qs = buildExam(mulberry32(3), b);
    expect(qs).toHaveLength(EXAM_LENGTH);
    expect(EXAM_LENGTH).toBe(20);
    expect(EXAM_COUNTS).toEqual({ logic: 5, perception: 5, spatial: 4, memory: 3, verbalNumeric: 3 });
    for (let i = 1; i < qs.length; i++) expect(qs[i].difficulty).toBeGreaterThanOrEqual(qs[i - 1].difficulty);
    for (const cat of CATEGORIES) {
      const ds = qs.filter((q) => categoryOf(q.skill) === cat).map((q) => q.difficulty);
      expect(ds).toHaveLength(EXAM_COUNTS[cat]);
      const third = EXAM_COUNTS[cat] / 3;
      for (const n of [ds.filter((d) => d <= 2).length, ds.filter((d) => d === 3).length, ds.filter((d) => d >= 4).length])
        expect(Math.abs(n - third)).toBeLessThanOrEqual(1);
    }
  });

  test('kategori içinde beceriler dönüşür; sözel yalnızca banka doluyken', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const without = buildExam(mulberry32(seed));
      expect(without.some((q) => q.skill === 'verbal')).toBe(false);
      for (const cat of CATEGORIES) {
        const skills = new Set(without.filter((q) => categoryOf(q.skill) === cat).map((q) => q.skill));
        expect(skills.size).toBe(Math.min(EXAM_COUNTS[cat], CATEGORY_SKILLS[cat].filter((s) => s !== 'verbal').length));
      }
      const withBank = buildExam(mulberry32(seed), bank);
      const verbal = withBank.filter((q) => q.skill === 'verbal');
      const n = CATEGORY_SKILLS.verbalNumeric.length;
      expect(verbal.length).toBeGreaterThanOrEqual(Math.floor(EXAM_COUNTS.verbalNumeric / n));
      expect(verbal.length).toBeLessThanOrEqual(Math.ceil(EXAM_COUNTS.verbalNumeric / n));
      expect(new Set(verbal.map((q) => q.id)).size).toBe(verbal.length);
    }
  });

  test('soru süresi: sabit süre + ezber gösterimi', () => {
    const rng = mulberry32(1);
    expect(questionSeconds(generateQuestion(rng, 'pattern', 3))).toBe(QUESTION_SECONDS);
    const m = generateQuestion(rng, 'memory', 3);
    const ms = (m.stimulus as { memorizeMs: number }).memorizeMs;
    expect(questionSeconds(m)).toBe(QUESTION_SECONDS + Math.ceil(ms / 1000));
  });
});

describe('numaralı denemeler', () => {
  test('aynı deneme numarası aynı soruları, farklı numara farklı soruları verir', () => {
    const ids = (n: number) => buildExam(mulberry32(examSeed(n))).map((q) => q.id);
    expect(ids(1)).toEqual(ids(1));
    const all = Array.from({ length: EXAM_DENEME_COUNT }, (_, i) => ids(i + 1).join('|'));
    expect(new Set(all).size).toBe(EXAM_DENEME_COUNT);
  });

  test.each([
    [20, 3], [17, 3], [16, 2], [13, 2], [12, 1], [8, 1], [7, 0], [0, 0],
  ])('%i doğru → %i yıldız', (correct, stars) => {
    expect(examStars(correct)).toBe(stars);
  });

  const q = buildExam(mulberry32(examSeed(1)));
  const items = (picks: (number | null)[]): ExamItem[] => picks.map((choice, i) => ({ question: q[i], choice }));

  test('sonuç: doğru sayısı, boş yanlış sayılır, rekor', () => {
    const right = q.slice(0, 3).map((x) => x.answerIndex);
    const wrong = (q[3].answerIndex + 1) % q[3].options.length;
    const o = examOutcome(1, items([...right, wrong, null]), 2);
    expect(o).toMatchObject({ deneme: 1, correct: 3, total: 5, stars: 0, previousBest: 2, newRecord: true });
    expect(examOutcome(1, items([...right]), 3).newRecord).toBe(false);
  });

  test('rekor yalnız artarsa yazılır, aksi hâlde aynı nesne', () => {
    const best = { 1: 10 };
    const o = (correct: number) => ({ ...examOutcome(1, [], correct), correct, newRecord: correct > 10 });
    expect(applyExamResult(best, o(9))).toBe(best);
    expect(applyExamResult(best, o(10))).toBe(best);
    expect(applyExamResult(best, o(12))).toEqual({ 1: 12 });
    expect(applyExamResult({}, { ...examOutcome(2, [], 0), correct: 5, newRecord: true })).toEqual({ 2: 5 });
    // İlk tamamlama 0 doğruyla bitse de kaydedilir (önceki rekor yok = -1).
    expect(applyExamResult({}, examOutcome(3, [], -1))).toEqual({ 3: 0 });
  });

  test('bozuk cihaz kaydı temizlenir', () => {
    expect(sanitizeExamBest(null)).toEqual({});
    expect(sanitizeExamBest([1, 2])).toEqual({});
    expect(sanitizeExamBest({ 1: 12, 2: -1, 3: 21, 4: 2.5, x: 3, 0: 4, 99: 5, 5: '7' })).toEqual({ 1: 12 });
  });
});

test('parseDeneme: yalnız 1..5 arası tam sayı', () => {
  expect(parseDeneme('1')).toBe(1);
  expect(parseDeneme('5')).toBe(5);
  for (const bad of ['0', '6', '-1', '1.5', 'abc', '', undefined, ['1']]) expect(parseDeneme(bad)).toBeNull();
});

test('reviewStatus: boş / doğru / yanlış', () => {
  const q = buildExam(mulberry32(examSeed(2)))[0];
  expect(reviewStatus({ question: q, choice: null })).toBe('blank');
  expect(reviewStatus({ question: q, choice: q.answerIndex })).toBe('correct');
  expect(reviewStatus({ question: q, choice: (q.answerIndex + 1) % q.options.length })).toBe('wrong');
});
