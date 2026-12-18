import { newProfile } from '../adaptive';
import { nextQuestion, nextTopicQuestion } from '../next';
import { mulberry32 } from '../random';
import { parseReady, pickReady, READY_PREFIX, readyToQuestion, type ReadyQuestion } from '../ready';
import { variantKey, type VariantStats } from '../variantStats';

const img = (file: string) => ({ file, w: 400, h: 300 });

function row(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'ma-01-orta-01',
    skill: 'pattern',
    variant: 'cycle',
    difficulty: 3,
    prompt: 'Sıradaki şekil hangisi?',
    note: null,
    image: img('ma-01-orta-01-q.webp'),
    study: null,
    options: [{ image: img('a.webp') }, { image: img('b.webp') }, { text: '12' }, { text: '15' }],
    answer: 2,
    ...over,
  };
}

const ready = (over: Record<string, unknown> = {}) => parseReady(row(over))!;

describe('parseReady (sunucudan gelen güvenilmez satır)', () => {
  test('geçerli satırı kabul eder', () => {
    const r = ready();
    expect(r.options).toHaveLength(4);
    expect(r.options[2]).toEqual({ text: '12' });
  });

  test.each([
    ['bilinmeyen beceri', { skill: 'verbal' }],
    ['kötü tip etiketi', { variant: 'Büyük Harf' }],
    ['cevap şık dışında', { answer: 4 }],
    ['tek şık', { options: [{ text: 'a' }] }],
    ['dosya adında yol', { image: img('../gizli.webp') }],
    ['webp olmayan dosya', { image: img('a.png') }],
    ['bozuk ezber', { study: { image: img('s.webp'), prompt: 'Bak', seconds: 0 } }],
    ['zorluk aralık dışı', { difficulty: 9 }],
  ])('reddeder: %s', (_name, over) => {
    expect(parseReady(row(over))).toBeNull();
  });
});

describe('readyToQuestion', () => {
  test('şık sırası paketteki gibi kalır, kimlik önekli', () => {
    const q = readyToQuestion(ready());
    expect(q.id).toBe(READY_PREFIX + 'ma-01-orta-01');
    expect(q.answerIndex).toBe(2);
    expect(q.options[2]).toEqual({ type: 'text', value: '12' });
    expect('memorizeMs' in q.stimulus).toBe(false);
  });

  test('ezber sorusunda süre milisaniyeye çevrilir', () => {
    const q = readyToQuestion(ready({ study: { image: img('s.webp'), prompt: 'Aklında tut.', seconds: 8 } }));
    expect(q.stimulus.type === 'image' && q.stimulus.memorizeMs).toBe(8000);
  });
});

describe('pickReady', () => {
  const pool: ReadyQuestion[] = [
    ready({ id: 'a', difficulty: 3 }),
    ready({ id: 'b', difficulty: 4 }),
    ready({ id: 'c', difficulty: 4, variant: 'rotate' }),
    ready({ id: 'd', difficulty: 3, skill: 'matrix', variant: 'latin' }),
  ];
  const rng = mulberry32(1);

  test('seviye 1 ve uzak zorlukta hazır soru yok', () => {
    expect(pickReady(rng, pool, 'pattern', 1, new Set())).toBeNull();
    expect(pickReady(rng, [ready({ difficulty: 5 })], 'pattern', 3, new Set())).toBeNull();
  });

  test('en yakın zorluk, beceri ve tip süzülür', () => {
    expect(pickReady(rng, pool, 'pattern', 3, new Set())!.id).toBe('a');
    expect(pickReady(rng, pool, 'pattern', 4, new Set(), 'rotate')!.id).toBe('c');
    expect(pickReady(rng, pool, 'matrix', 3, new Set())!.id).toBe('d');
  });

  test('yakın zamanda görüleni atlar; hepsi görüldüyse yine verir', () => {
    expect(pickReady(rng, pool, 'pattern', 3, new Set([READY_PREFIX + 'a']))!.id).not.toBe('a');
    const only = [ready({ id: 'x' })];
    expect(pickReady(rng, only, 'pattern', 3, new Set([READY_PREFIX + 'x']))!.id).toBe('x');
  });
});

describe('nextQuestion karışımı', () => {
  const pool: ReadyQuestion[] = Array.from({ length: 40 }, (_, i) =>
    ready({ id: `p${i}`, difficulty: 3 + (i % 2), variant: i % 4 === 0 ? 'count-step' : 'cycle' }),
  );

  test('becerinin soruları yaklaşık yarı yarıya hazır sorulardan gelir ve tekrar etmez', () => {
    const rng = mulberry32(42);
    const recent: string[] = [];
    const profile = newProfile();
    let readyCount = 0;
    let N = 0; // odak verilse de bazı sorular başka becerilerden gelir: oran yalnız bu becerinin sorularında
    const seen: string[] = [];
    for (let i = 0; i < 600; i++) {
      const q = nextQuestion(rng, profile, [], recent, 'pattern', 3, undefined, undefined, pool);
      if (q.skill !== 'pattern') continue;
      N++;
      if (q.id.startsWith(READY_PREFIX)) {
        readyCount++;
        seen.push(q.id);
      }
    }
    expect(readyCount / N).toBeGreaterThan(0.4);
    expect(readyCount / N).toBeLessThan(0.6);
    // Havuz 40 soru: ilk 40 hazır soru birbirinden farklı.
    expect(new Set(seen.slice(0, 40)).size).toBe(40);
  });

  test('zayıf tip yalnız hazır sorularda varsa oradan gelir', () => {
    const stats: VariantStats = { [variantKey('pattern', 'cycle')]: { attempts: 30, correct: 30 } };
    for (const v of ['block', 'shape-color', 'rotate', 'part-removal']) stats[variantKey('pattern', v)] = { attempts: 30, correct: 29 };
    stats[variantKey('pattern', 'count-step')] = { attempts: 30, correct: 3 };
    const rng = mulberry32(7);
    let hits = 0;
    let N = 0;
    for (let i = 0; i < 400; i++) {
      const q = nextQuestion(rng, newProfile(), [], [], 'pattern', 3, undefined, stats, pool);
      if (q.skill !== 'pattern') continue;
      N++;
      if (q.variant === 'count-step') hits++;
    }
    expect(hits / N).toBeGreaterThan(0.45);
  });

  test('hazır soru yoksa davranış değişmez (yalnız üreteç)', () => {
    const q = nextTopicQuestion(mulberry32(3), [], [], 'pattern', 4);
    expect(q.id.startsWith(READY_PREFIX)).toBe(false);
  });
});
