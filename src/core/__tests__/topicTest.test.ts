import { mulberry32 } from '../random';
import {
  TOPIC_TEST_LENGTH,
  applyResult,
  isTopicVisible,
  resultTitle,
  sanitizeTopicStars,
  starsFor,
  testOutcome,
  topicDifficulty,
  topicExitAction,
  topicProgress,
  type Stars,
  type TopicStars,
} from '../topicTest';
import type { Skill } from '../types';

const makeAnswers = (correct: number, total: number): { correct: boolean }[] =>
  Array.from({ length: total }, (_, i) => ({ correct: i < correct }));

describe('starsFor', () => {
  it.each([
    [-5, 0],
    [-1, 0],
    [0, 0],
    [3, 0],
    [4, 1],
    [6, 1],
    [7, 2],
    [8, 2],
    [9, 3],
    [10, 3],
    [12, 3],
  ] as const)('%i doğru → %i yıldız', (correct, expected) => {
    expect(starsFor(correct)).toBe(expected);
  });
});

describe('testOutcome', () => {
  it('tamamlanan testte doğru sayısı, yıldız ve yeni rekor hesaplanır', () => {
    const out = testOutcome('pattern', makeAnswers(9, TOPIC_TEST_LENGTH), 2);
    expect(out).toEqual({
      skill: 'pattern',
      correct: 9,
      total: 10,
      complete: true,
      stars: 3,
      previousBest: 2,
      newRecord: true,
    });
  });

  it('10 sorudan az cevaplı test tamamlanmamış sayılır, yıldız ve rekor almaz', () => {
    const nineCorrect = testOutcome('pattern', makeAnswers(9, 9), 0);
    expect(nineCorrect).toEqual({
      skill: 'pattern',
      correct: 9,
      total: 9,
      complete: false,
      stars: 0,
      previousBest: 0,
      newRecord: false,
    });

    const threeOfFive = testOutcome('mirror', makeAnswers(3, 5), 1);
    expect(threeOfFive.complete).toBe(false);
    expect(threeOfFive.stars).toBe(0);
    expect(threeOfFive.newRecord).toBe(false);
  });

  it('eşit veya daha düşük yıldız yeni rekor sayılmaz', () => {
    const same = testOutcome('matrix', makeAnswers(7, 10), 2);
    expect(same.stars).toBe(2);
    expect(same.newRecord).toBe(false);

    const lower = testOutcome('matrix', makeAnswers(4, 10), 3);
    expect(lower.stars).toBe(1);
    expect(lower.newRecord).toBe(false);

    const zeroOnZero = testOutcome('matrix', makeAnswers(3, 10), 0);
    expect(zeroOnZero.stars).toBe(0);
    expect(zeroOnZero.newRecord).toBe(false);
  });
});

describe('applyResult', () => {
  it('tamamlanmış yeni rekoru kaydeder', () => {
    const prev: TopicStars = { pattern: 1 };
    const outcome = testOutcome('pattern', makeAnswers(8, 10), 1);
    const next = applyResult(prev, outcome);

    expect(next).toEqual({ pattern: 2 });
    expect(next).not.toBe(prev);
    expect(prev).toEqual({ pattern: 1 });
  });

  it('rekor düşmez: önce 3★, sonra 1★ → kayıt 3 kalır ve aynı nesne döner', () => {
    const prev: TopicStars = { pattern: 3 };
    const outcome = testOutcome('pattern', makeAnswers(4, 10), 3);
    const next = applyResult(prev, outcome);

    expect(next).toBe(prev);
    expect(next.pattern).toBe(3);
  });

  it('eşit sonuç rekor değildir ve aynı nesneyi döner', () => {
    const prev: TopicStars = { cubes: 2 };
    const outcome = testOutcome('cubes', makeAnswers(7, 10), 2);

    expect(applyResult(prev, outcome)).toBe(prev);
  });

  it('tamamlanmamış test kaydı değiştirmez ve aynı nesneyi döner', () => {
    const prev: TopicStars = {};
    const outcome = testOutcome('pattern', makeAnswers(9, 9), 0);

    expect(applyResult(prev, outcome)).toBe(prev);
  });

  it('previousBest güncel kayıttan eski kalsa bile yıldız düşmez', () => {
    const prev: TopicStars = { pattern: 3 };
    const staleOutcome = testOutcome('pattern', makeAnswers(7, 10), 0);

    expect(staleOutcome.newRecord).toBe(true);
    expect(applyResult(prev, staleOutcome)).toBe(prev);
  });
});

describe('sanitizeTopicStars', () => {
  it('nesne olmayan girdilerde boş nesne döner', () => {
    expect(sanitizeTopicStars('x')).toEqual({});
    expect(sanitizeTopicStars(null)).toEqual({});
    expect(sanitizeTopicStars(undefined)).toEqual({});
    expect(sanitizeTopicStars(42)).toEqual({});
    expect(sanitizeTopicStars([1, 2, 3])).toEqual({});
  });

  it('geçersiz anahtarları ve 0–3 tam sayı olmayan değerleri atar, geçerlileri korur', () => {
    expect(
      sanitizeTopicStars({
        pattern: 7,
        nope: 2,
        mirror: -1,
        matrix: 1.5,
        number: '2',
        memory: NaN,
        rotation: Infinity,
        cubes: 0,
        shadow: 1,
        fold: 2,
        verbal: 3,
      }),
    ).toEqual({
      cubes: 0,
      shadow: 1,
      fold: 2,
      verbal: 3,
    });
  });
});

describe('isTopicVisible', () => {
  const bankOf = (skill: Skill, count: number) => Array.from({ length: count }, () => ({ skill }));

  it('prosedürel konular boş bankada bile görünür', () => {
    expect(isTopicVisible('pattern', [])).toBe(true);
    expect(isTopicVisible('memory', [])).toBe(true);
  });

  it('banka konusu (verbal) yalnız en az 10 verbal sorusu varsa görünür', () => {
    expect(isTopicVisible('verbal', [])).toBe(false);
    expect(isTopicVisible('verbal', bankOf('verbal', 9))).toBe(false);
    expect(isTopicVisible('verbal', bankOf('verbal', 10))).toBe(true);
    expect(isTopicVisible('verbal', bankOf('pattern', 10))).toBe(false);
  });
});

describe('resultTitle', () => {
  it.each([
    [9, 3, 'Mükemmel!'],
    [7, 2, 'Harika!'],
    [4, 1, 'Güzel iş!'],
    [3, 0, 'Tekrar deneyelim!'],
  ] as [number, Stars, string][])('%i doğru (%i★) → %s', (correct, expectedStars, expectedTitle) => {
    const out = testOutcome('pattern', makeAnswers(correct, 10), 0);
    expect(out.stars).toBe(expectedStars);
    expect(resultTitle(out)).toBe(expectedTitle);
  });

  it('tamamlanmamış testte sabit yönlendirme metni döner', () => {
    const out = testOutcome('pattern', makeAnswers(3, 3), 0);
    expect(resultTitle(out)).toBe('Yıldız için 10 soruyu bitir');
  });
});

describe('topicProgress (Konular ilerleme kartı)', () => {
  it('hiç yıldız yokken 0', () => {
    expect(topicProgress(['pattern', 'matrix'], {})).toEqual({ earned: 0, max: 6, completed: 0, total: 2 });
  });

  it('yıldızları toplar, en az 1 yıldızlıyı tamamlanmış sayar', () => {
    expect(topicProgress(['pattern', 'matrix', 'odd'], { pattern: 3, matrix: 1, odd: 0 })).toEqual({
      earned: 4,
      max: 9,
      completed: 2,
      total: 3,
    });
  });

  it('listede olmayan (görünmeyen) konunun yıldızını saymaz', () => {
    expect(topicProgress(['pattern'], { pattern: 2, verbal: 3 })).toEqual({ earned: 2, max: 3, completed: 1, total: 1 });
  });
});

describe('topicExitAction', () => {
  it('ilk soruda da (hiç cevap yokken) onay sorar', () => {
    expect(topicExitAction(false, false)).toBe('confirm');
  });
  it('çıkış zaten başladıysa ikinci basış yok sayılır (konu sayfası da kapanmasın)', () => {
    expect(topicExitAction(false, true)).toBe('ignore');
  });
  it('test bittiyse karışmaz', () => {
    expect(topicExitAction(true, false)).toBe('ignore');
    expect(topicExitAction(true, true)).toBe('ignore');
  });
});

describe('topicDifficulty', () => {
  it('200 tohumda adımlara göre zorluk sınırlarını hiç aşmaz (0–2 → {1,2}, 3–5 → 3, 6–9 → {4,5})', () => {
    const easySeen = new Set<number>();
    const hardSeen = new Set<number>();

    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      for (const step of [0, 1, 2]) {
        const d = topicDifficulty(step, rng);
        expect([1, 2]).toContain(d);
        easySeen.add(d);
      }
      for (const step of [3, 4, 5]) {
        expect(topicDifficulty(step, rng)).toBe(3);
      }
      for (const step of [6, 7, 8, 9]) {
        const d = topicDifficulty(step, rng);
        expect([4, 5]).toContain(d);
        hardSeen.add(d);
      }
    }

    expect(easySeen).toEqual(new Set([1, 2]));
    expect(hardSeen).toEqual(new Set([4, 5]));
  });

  it('negatif adımlar 0 gibi ({1,2}), 9 üstü adımlar 9 gibi ({4,5}) davranır', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      expect([1, 2]).toContain(topicDifficulty(-1, rng));
      expect([1, 2]).toContain(topicDifficulty(-10, rng));
      expect([4, 5]).toContain(topicDifficulty(10, rng));
      expect([4, 5]).toContain(topicDifficulty(99, rng));
    }
  });
});
