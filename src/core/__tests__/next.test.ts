import { newProfile, targetDifficulty, type Profile } from '../adaptive';
import { type BankQuestion } from '../bank';
import { nextQuestion, nextTopicQuestion, parseLevel } from '../next';
import { mulberry32 } from '../random';
import { PROCEDURAL_SKILLS, SKILLS, type Skill } from '../types';

const makeProfile = (ability: number, attempts = 5): Profile =>
  Object.fromEntries(SKILLS.map((s) => [s, { ability, attempts, correct: Math.floor(attempts / 2) }])) as Profile;

const makeBank = (): BankQuestion[] =>
  [1, 2, 3, 4, 5].map((difficulty, i) => ({
    id: `v${i}`,
    skill: 'verbal',
    difficulty,
    instruction: `Soru ${difficulty}`,
    content: `İçerik ${difficulty}`,
    options: ['A', 'B', 'C', 'D'],
    answerIndex: 0,
    explanation: 'Açıklama',
  }));

describe('parseLevel', () => {
  test.each([
    [1, 1],
    [3, 3],
    [5, 5],
    ['1', 1],
    [' 3 ', 3],
    ['5', 5],
  ])('geçerli seviye kabul edilir: %p → %p', (input, expected) => {
    expect(parseLevel(input)).toBe(expected);
  });

  test.each([0, 6, -1, 2.5, NaN, Infinity, '0', '6', '2.5', 'abc', '', undefined, null, ['2']])(
    'aralık dışı veya geçersiz değer undefined döner: %p',
    (input) => {
      expect(parseLevel(input)).toBeUndefined();
    },
  );
});

describe('nextQuestion sabit zorluk ve uyarlamalı davranış', () => {
  test('level verildiğinde prosedürel sorularda profil yeteneğinden bağımsız sabitlenir', () => {
    const low = makeProfile(0.5);
    const high = makeProfile(5.5);

    for (const profile of [low, high]) {
      for (const level of [1, 2, 3, 4, 5]) {
        const rng = mulberry32(level * 17);
        for (const skill of PROCEDURAL_SKILLS) {
          const q = nextQuestion(rng, profile, [], [], skill, level);
          expect(q.difficulty).toBe(level);
        }
      }
    }
  });

  test('level verildiğinde banka sorusunda da pickBankQuestion bu zorluğu kullanır', () => {
    const low = makeProfile(0.5); // normalde targetDifficulty(0.5) === 1 seçer
    const bank = makeBank();
    const rng = mulberry32(42);

    let verbalCount = 0;
    for (let i = 0; i < 40; i++) {
      const q = nextQuestion(rng, low, bank, [], 'verbal', 5);
      expect(q.difficulty).toBe(5);
      if (q.skill === 'verbal') verbalCount++;
    }
    expect(verbalCount).toBeGreaterThan(0);

    // Aynı profille level verilmezse banka sorusu uyarlamalı zorluğu (1) seçer.
    let adaptiveVerbalCount = 0;
    for (let i = 0; i < 40; i++) {
      const q = nextQuestion(rng, low, bank, [], 'verbal');
      expect(q.difficulty).toBe(1);
      if (q.skill === 'verbal') adaptiveVerbalCount++;
    }
    expect(adaptiveVerbalCount).toBeGreaterThan(0);
  });

  test('level verilmediğinde eski uyarlamalı davranış korunur', () => {
    const low = makeProfile(0.5);
    const high = makeProfile(5.5);
    const rng = mulberry32(99);

    for (let i = 0; i < 30; i++) {
      const qLow = nextQuestion(rng, low, [], []);
      expect(qLow.difficulty).toBe(1);
      expect(qLow.difficulty).toBe(targetDifficulty(low[qLow.skill].ability));

      const qHigh = nextQuestion(rng, high, [], []);
      expect(qHigh.difficulty).toBe(5);
      expect(qHigh.difficulty).toBe(targetDifficulty(high[qHigh.skill].ability));
    }

    const mixed = newProfile();
    mixed.number = { ability: 4.5, attempts: 5, correct: 4 };
    mixed.matrix = { ability: 1.0, attempts: 5, correct: 1 };
    for (let i = 0; i < 30; i++) {
      const skill: Skill = i % 2 === 0 ? 'number' : 'matrix';
      const q = nextQuestion(rng, mixed, [], [], skill);
      expect(q.difficulty).toBe(targetDifficulty(mixed[q.skill].ability));
    }
  });

  test('geçersiz level verildiğinde yok sayılır ve uyarlama motoru kullanılır', () => {
    const high = makeProfile(5.5);
    const rng = mulberry32(13);
    for (const invalid of [0, 6, 2.5, NaN]) {
      const q = nextQuestion(rng, high, [], [], 'pattern', invalid);
      expect(q.difficulty).toBe(targetDifficulty(high[q.skill].ability));
    }
  });
});

describe('nextTopicQuestion', () => {
  const makeVerbalBank = (count: number): BankQuestion[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `v${i}`,
      skill: 'verbal',
      difficulty: (i % 5) + 1,
      instruction: `Sözel soru ${i}`,
      content: `Metin ${i}`,
      options: ['A', 'B', 'C', 'D'],
      answerIndex: 0,
      explanation: 'Açıklama',
    }));

  test('prosedürel becerilerde 200 tohumun tamamında yalnız seçilen beceriyi üretir', () => {
    for (const skill of ['pattern', 'rotation', 'memory'] as const) {
      for (let seed = 1; seed <= 200; seed++) {
        const step = seed % 10;
        const q = nextTopicQuestion(mulberry32(seed), [], [], skill, step);
        expect(q.skill).toBe(skill);
        if (step <= 2) expect([1, 2]).toContain(q.difficulty);
        else if (step <= 5) expect(q.difficulty).toBe(3);
        else expect([4, 5]).toContain(q.difficulty);
      }
    }
  });

  test('step 0 sorusunun zorluğu ≤2, step 9 sorusunun zorluğu ≥4 olur', () => {
    const bank = makeVerbalBank(10);
    for (let seed = 1; seed <= 50; seed++) {
      const qEasy = nextTopicQuestion(mulberry32(seed), [], [], 'pattern', 0);
      expect(qEasy.difficulty).toBeLessThanOrEqual(2);

      const qHard = nextTopicQuestion(mulberry32(seed), [], [], 'pattern', 9);
      expect(qHard.difficulty).toBeGreaterThanOrEqual(4);

      const qVerbalEasy = nextTopicQuestion(mulberry32(seed), bank, [], 'verbal', 0);
      expect(qVerbalEasy.difficulty).toBeLessThanOrEqual(2);

      const qVerbalHard = nextTopicQuestion(mulberry32(seed), bank, [], 'verbal', 9);
      expect(qVerbalHard.difficulty).toBeGreaterThanOrEqual(4);
    }
  });

  test('10 soruluk küçük bankayla verbal konusunda 200 tohumda yalnız verbal döner ve 10 soruda tekrar etmez', () => {
    const bank = makeVerbalBank(10);

    for (let seed = 1; seed <= 200; seed++) {
      const q = nextTopicQuestion(mulberry32(seed), bank, [], 'verbal', seed % 10);
      expect(q.skill).toBe('verbal');
    }

    const recent: string[] = [];
    const rng = mulberry32(77);
    const ids = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const q = nextTopicQuestion(rng, bank, recent, 'verbal', i);
      expect(q.skill).toBe('verbal');
      ids.add(q.id);
    }
    expect(ids.size).toBe(10);
  });
});
