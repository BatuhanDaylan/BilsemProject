import type { BankQuestion } from '../bank';
import { generateQuestion } from '../generators';
import { mulberry32 } from '../random';
import type { ReadyQuestion } from '../ready';
import { MAX_TESTS, MIN_TESTS, planPool, planProcedural, slots, testCount, type PoolItem } from '../testPlan';
import {
  isUnlocked,
  mergeResult,
  mergeResults,
  parseFrozen,
  parseResult,
  parseTest,
  resolveTest,
  sanitizeResults,
  skillStars,
  testsForSkill,
  testsProgress,
  type TopicTest,
} from '../topicTests';

const items10 = (p: string) => Array.from({ length: 10 }, (_, i) => `${p}${String(i + 1).padStart(4, '0')}`);

function frozenRow(seed: number, skill: 'rotation' | 'pattern' = 'rotation', d = 3) {
  const q = generateQuestion(mulberry32(seed), skill, d);
  const { id: _id, skill: s, variant, difficulty, ...payload } = q;
  return { q, row: { id: `g-${s}-${String(seed).padStart(4, '0')}`, skill: s, variant, difficulty, payload } };
}

describe('parseTest', () => {
  const ok = { id: 'rotation-01', skill: 'rotation', number: 1, difficulty: 2, items: items10('g:g-rotation-') };
  it('geçerli testi kabul eder', () => expect(parseTest(ok)).toEqual(ok));
  it.each([
    ['kimlik', { ...ok, id: 'Rotation-1' }],
    ['beceri', { ...ok, skill: 'uçmak' }],
    ['numara', { ...ok, number: 0 }],
    ['zorluk', { ...ok, difficulty: 6 }],
    ['9 soru', { ...ok, items: ok.items.slice(0, 9) }],
    ['bozuk başvuru', { ...ok, items: [...ok.items.slice(0, 9), 'x:1'] }],
  ])('bozuk %s reddedilir', (_n, row) => expect(parseTest(row)).toBeNull());
});

describe('parseFrozen', () => {
  it('dondurulmuş soru aynen geri gelir (kimlik dondurulmuş id)', () => {
    const { q, row } = frozenRow(7);
    expect(parseFrozen(row)).toEqual({ ...q, id: row.id });
  });
  it('cevap indeksi şık dışındaysa veya şık yoksa reddeder', () => {
    const { row } = frozenRow(8);
    expect(parseFrozen({ ...row, payload: { ...row.payload, answerIndex: 9 } })).toBeNull();
    expect(parseFrozen({ ...row, payload: { ...row.payload, options: [] } })).toBeNull();
    expect(parseFrozen({ ...row, skill: 'verbal' })).toBeNull(); // sözel dondurulmaz
  });
});

describe('resolveTest', () => {
  const ready: ReadyQuestion = {
    id: 'sc90-01', skill: 'rotation', variant: 'grid-rotate', difficulty: 2, prompt: 'Hangisi?', note: null,
    image: { file: 'a.webp', w: 10, h: 10 }, study: null,
    options: [{ text: '1' }, { text: '2' }], answer: 1,
  };
  const frozen = Array.from({ length: 9 }, (_, i) => frozenRow(100 + i).row);
  const pools = {
    ready: new Map([[ready.id, ready]]),
    frozen: new Map(frozen.map((r) => [r.id, parseFrozen(r)!])),
    bank: new Map<string, BankQuestion>(),
  };
  const test: TopicTest = {
    id: 'rotation-01', skill: 'rotation', number: 1, difficulty: 2,
    items: ['r:sc90-01', ...frozen.map((r) => `g:${r.id}`)],
  };
  it('10 soruyu sırasıyla verir', () => {
    const qs = resolveTest(test, pools, mulberry32(1))!;
    expect(qs).toHaveLength(10);
    expect(qs[0].id).toBe('ready-sc90-01');
    expect(qs.slice(1).map((q) => q.id)).toEqual(frozen.map((r) => r.id));
  });
  it('eksik soru varsa test açılmaz', () => {
    expect(resolveTest({ ...test, items: [...test.items.slice(0, 9), 'g:g-rotation-9999'] }, pools, mulberry32(1))).toBeNull();
  });
  it('başka konunun sorusu testi geçersiz kılar', () => {
    const other = frozenRow(5, 'pattern').row;
    const p2 = { ...pools, frozen: new Map([...pools.frozen, [other.id, parseFrozen(other)!]]) };
    expect(resolveTest({ ...test, items: [...test.items.slice(0, 9), `g:${other.id}`] }, p2, mulberry32(1))).toBeNull();
  });
});

describe('kilit ve yıldız', () => {
  const tests: TopicTest[] = [3, 1, 2].map((n) => ({
    id: `rotation-0${n}`, skill: 'rotation', number: n, difficulty: n, items: items10('g:g-rotation-'),
  }));
  const ordered = testsForSkill(tests, 'rotation');
  it('testler numara sırasıyla', () => expect(ordered.map((t) => t.number)).toEqual([1, 2, 3]));
  it('ilk test açık; sonraki önceki ≥1 yıldızla açılır', () => {
    expect(isUnlocked(ordered, 0, {})).toBe(true);
    expect(isUnlocked(ordered, 1, {})).toBe(false);
    const zero = { 'rotation-01': mergeResult(undefined, 'rotation-01', 3) }; // 3 doğru → 0 yıldız
    expect(isUnlocked(ordered, 1, zero)).toBe(false);
    const one = { 'rotation-01': mergeResult(undefined, 'rotation-01', 4) }; // 4 doğru → 1 yıldız
    expect(isUnlocked(ordered, 1, one)).toBe(true);
    expect(isUnlocked(ordered, 2, one)).toBe(false);
  });
  it('en iyi sonuç geri gitmez, deneme sayısı artar', () => {
    const a = mergeResult(undefined, 'rotation-01', 9);
    const b = mergeResult(a, 'rotation-01', 5);
    expect(b).toEqual({ testId: 'rotation-01', bestCorrect: 9, bestStars: 3, attempts: 2 });
    expect(skillStars(ordered, { 'rotation-01': b })).toEqual({ stars: 3, max: 9 });
  });
  it('sonuç satırı doğrulanır, yıldız doğru sayısından türetilir', () => {
    expect(parseResult({ test_id: 'rotation-01', best_correct: 7, attempts: 2 })).toEqual({
      testId: 'rotation-01', bestCorrect: 7, bestStars: 2, attempts: 2,
    });
    expect(parseResult({ test_id: 'rotation-01', best_correct: 11, attempts: 1 })).toBeNull();
  });
});

describe('testPlan', () => {
  it('test sayısı 8-15', () => {
    expect(testCount(0)).toBe(MIN_TESTS);
    expect(testCount(60)).toBe(12);
    expect(testCount(1000)).toBe(MAX_TESTS);
  });
  it('hazır yerleri tam r tane ve eşit aralıklı', () => {
    const s = slots(100, 50);
    expect(s.filter((x) => x.ready)).toHaveLength(50);
    expect(s[0].target).toBe(1);
    expect(s[99].target).toBe(5);
  });

  function plan(readyCount: number) {
    const ready: PoolItem[] = Array.from({ length: readyCount }, (_, i) => ({ ref: `r:q${i}`, difficulty: 2 + (i % 4) }));
    let n = 0;
    const tests = planProcedural(ready, (d) => ({ ref: `g:${++n}`, difficulty: d }));
    return { tests, refs: tests.flatMap((t) => t.items) };
  }

  it('her soru bir kez; hazır en fazla yarı; zorluk 1 → 5 yükselir', () => {
    const { tests, refs } = plan(200);
    expect(tests).toHaveLength(MAX_TESTS);
    expect(new Set(refs).size).toBe(refs.length);
    expect(refs.filter((r) => r.startsWith('r:')).length).toBe(refs.length / 2);
    expect(tests[0].difficulty).toBeLessThanOrEqual(2);
    expect(tests.at(-1)!.difficulty).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < tests.length; i++) expect(tests[i].difficulty).toBeGreaterThanOrEqual(tests[i - 1].difficulty);
  });
  it('hazır sorusu olmayan konu tamamen üreteçten, en az 8 test', () => {
    const { tests, refs } = plan(0);
    expect(tests).toHaveLength(MIN_TESTS);
    expect(refs.every((r) => r.startsWith('g:'))).toBe(true);
  });
  it('sabit havuz: 10dan az soru → test yok; 23 → 2 test; 325 → 32 test, tekrarsız ve artan zorluk', () => {
    const pool = (k: number) => Array.from({ length: k }, (_, i) => ({ ref: `r:${i}`, difficulty: 2 + (i % 4) }));
    expect(planPool(pool(9))).toHaveLength(0);
    expect(planPool(pool(23))).toHaveLength(2);
    const big = planPool(pool(325));
    expect(big).toHaveLength(32);
    const refs = big.flatMap((t) => t.items);
    expect(new Set(refs).size).toBe(320);
    for (let i = 1; i < big.length; i++) expect(big[i].difficulty).toBeGreaterThanOrEqual(big[i - 1].difficulty);
  });
});

describe('sonuç birleştirme ve ilerleme', () => {
  const r = (id: string, c: number, a = 1) => ({ ...mergeResult(undefined, id, c), attempts: a });
  it('önbellek doğrulanır: bozuk girdi atılır, yıldız yeniden hesaplanır', () => {
    expect(
      sanitizeResults({
        'rotation-01': { bestCorrect: 9, bestStars: 0, attempts: 2 },
        'rotation-02': { bestCorrect: 12, attempts: 1 },
        kötü: { bestCorrect: 5, attempts: 1 },
      }),
    ).toEqual({ 'rotation-01': { testId: 'rotation-01', bestCorrect: 9, bestStars: 3, attempts: 2 } });
  });
  it('birleşimde en iyi doğru ve en çok deneme kazanır', () => {
    const merged = mergeResults({ 'rotation-01': r('rotation-01', 9, 1) }, { 'rotation-01': r('rotation-01', 4, 5), 'rotation-02': r('rotation-02', 7) });
    expect(merged['rotation-01']).toMatchObject({ bestCorrect: 9, bestStars: 3, attempts: 5 });
    expect(merged['rotation-02']).toMatchObject({ bestCorrect: 7, bestStars: 2 });
  });
  it('konu, bütün testleri ≥1 yıldızla geçilince tamamlanır', () => {
    const tests: TopicTest[] = [1, 2].map((n) => ({ id: `mirror-0${n}`, skill: 'mirror', number: n, difficulty: n, items: items10('g:g-mirror-') }));
    const half = testsProgress(['mirror', 'pattern'], tests, { 'mirror-01': r('mirror-01', 10) });
    expect(half).toMatchObject({ earned: 3, max: 6, completed: 0, total: 2 });
    const all = testsProgress(['mirror'], tests, { 'mirror-01': r('mirror-01', 10), 'mirror-02': r('mirror-02', 4) });
    expect(all).toMatchObject({ earned: 4, max: 6, completed: 1 });
  });
});
