import {
  STOP_COUNT,
  STOP_LENGTH,
  completeStop,
  initialAdventure,
  parseStop,
  sanitizeAdventure,
  stopStars,
  type AdventureState,
} from '../adventure';

describe('stopStars', () => {
  it('sabitler beklenen değerlerde', () => {
    expect(STOP_COUNT).toBe(30);
    expect(STOP_LENGTH).toBe(5);
  });

  it.each([
    [-2, 0],
    [-1, 0],
    [0, 0],
    [1, 0],
    [2, 1],
    [3, 1],
    [4, 2],
    [5, 3],
    [6, 3],
  ] as const)('%i doğru → %i yıldız', (correct, expected) => {
    expect(stopStars(correct)).toBe(expected);
  });
});

describe('completeStop', () => {
  it('açık son durağı bitirince sıradaki durağı açar ve yıldızı kaydeder', () => {
    const s1 = completeStop(initialAdventure, 1, 2);
    expect(s1).toEqual({ reached: 2, stars: { 1: 2 } });
    expect(s1).not.toBe(initialAdventure);
    expect(initialAdventure).toEqual({ reached: 1, stars: {} });

    const s2 = completeStop(s1, 2, 0);
    expect(s2).toEqual({ reached: 3, stars: { 1: 2, 2: 0 } });
  });

  it('yıldız düşmez; eşit veya daha düşük yıldızda eski durak aynı nesneyi döner', () => {
    const s: AdventureState = { reached: 3, stars: { 1: 3, 2: 2 } };
    expect(completeStop(s, 1, 1)).toBe(s);
    expect(completeStop(s, 1, 3)).toBe(s);
    expect(completeStop(s, 2, 0)).toBe(s);
    expect(completeStop(s, 2, 2)).toBe(s);
  });

  it('eski durağı daha yüksek yıldızla bitirince yıldız artar ama reached değişmez', () => {
    const s: AdventureState = { reached: 5, stars: { 1: 1, 2: 2, 3: 0, 4: 1 } };
    const next = completeStop(s, 1, 3);
    expect(next).toEqual({ reached: 5, stars: { 1: 3, 2: 2, 3: 0, 4: 1 } });
    expect(next).not.toBe(s);
  });

  it('kilitli veya aralık dışı duraklar yok sayılır ve aynı nesne döner', () => {
    const s: AdventureState = { reached: 3, stars: { 1: 2, 2: 1 } };
    expect(completeStop(s, 0, 3)).toBe(s);
    expect(completeStop(s, -1, 3)).toBe(s);
    expect(completeStop(s, 4, 3)).toBe(s);
    expect(completeStop(s, 30, 3)).toBe(s);
    expect(completeStop(s, 31, 3)).toBe(s);
    expect(completeStop(s, 1.5, 3)).toBe(s);
    expect(completeStop(s, Number.NaN, 3)).toBe(s);
  });

  it('son durakta (30) reached 30 olarak kalır', () => {
    const s: AdventureState = { reached: STOP_COUNT, stars: { 29: 2 } };
    const first = completeStop(s, 30, 2);
    expect(first).toEqual({ reached: 30, stars: { 29: 2, 30: 2 } });

    const improved = completeStop(first, 30, 3);
    expect(improved).toEqual({ reached: 30, stars: { 29: 2, 30: 3 } });

    expect(completeStop(improved, 30, 3)).toBe(improved);
    expect(completeStop(improved, 30, 1)).toBe(improved);
  });
});

describe('sanitizeAdventure', () => {
  it.each<unknown>([null, undefined, 'x', 42, [1, 2], true])(
    'nesne olmayan girdi (%p) → initialAdventure kopyası',
    (raw) => {
      const res = sanitizeAdventure(raw);
      expect(res).toEqual(initialAdventure);
      expect(res).not.toBe(initialAdventure);
      expect(res.stars).not.toBe(initialAdventure.stars);
    },
  );

  it('geçersiz reached değerlerini (negatif, 0, 31, kesirli, metin) 1 yapar', () => {
    for (const bad of [-5, 0, 31, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null, undefined]) {
      expect(sanitizeAdventure({ reached: bad, stars: {} })).toEqual({ reached: 1, stars: {} });
    }
  });

  it('geçersiz stars anahtarlarını ve değerlerini atar, geçerlileri korur', () => {
    expect(
      sanitizeAdventure({
        reached: 12,
        stars: {
          0: 2,
          '-1': 1,
          31: 3,
          '1.5': 2,
          '01': 2,
          x: 3,
          1: 0,
          2: 1,
          3: 2,
          30: 3,
          4: -1,
          5: 4,
          6: 2.5,
          7: '2',
          8: Number.NaN,
          9: Number.POSITIVE_INFINITY,
        },
      }),
    ).toEqual({
      reached: 12,
      stars: { 1: 0, 2: 1, 3: 2, 30: 3 },
    });
  });

  it('stars nesne değilse veya diziyse boş stars döner', () => {
    expect(sanitizeAdventure({ reached: 4, stars: null })).toEqual({ reached: 4, stars: {} });
    expect(sanitizeAdventure({ reached: 4, stars: [1, 2, 3] })).toEqual({ reached: 4, stars: {} });
    expect(sanitizeAdventure({ reached: 4, stars: 'bad' })).toEqual({ reached: 4, stars: {} });
  });
});

describe('parseStop', () => {
  it('yalnız 1..30 arası tam sayı dizgelerini kabul eder', () => {
    expect(parseStop('1')).toBe(1);
    expect(parseStop('15')).toBe(15);
    expect(parseStop('30')).toBe(30);
    for (const bad of ['0', '31', '-1', '1.5', 'abc', '', ' 1', '1 ', null, undefined, 1, ['1']]) {
      expect(parseStop(bad)).toBeNull();
    }
  });
});
