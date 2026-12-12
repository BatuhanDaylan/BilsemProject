import { mulberry32 } from '../random';
import {
  fromRows,
  mergeVariantStats,
  recordVariant,
  sanitizeVariantStats,
  weakestVariant,
  weakVariants,
  type VariantStats,
} from '../variantStats';

test('recordVariant sayar; tipsiz cevap istatistiği değiştirmez', () => {
  let s: VariantStats = {};
  s = recordVariant(s, 'matrix', 'xor', true);
  s = recordVariant(s, 'matrix', 'xor', false);
  expect(s['matrix:xor']).toEqual({ attempts: 2, correct: 1 });
  expect(recordVariant(s, 'matrix', undefined, true)).toBe(s);
});

test('birleştirme: anahtar başına çok denenen kazanır, iki taraftaki anahtarlar korunur', () => {
  const a = { 'matrix:xor': { attempts: 5, correct: 2 }, 'pattern:rotate': { attempts: 1, correct: 1 } };
  const b = { 'matrix:xor': { attempts: 3, correct: 3 }, 'cubes:count': { attempts: 2, correct: 0 } };
  expect(mergeVariantStats(a, b)).toEqual({
    'matrix:xor': { attempts: 5, correct: 2 },
    'pattern:rotate': { attempts: 1, correct: 1 },
    'cubes:count': { attempts: 2, correct: 0 },
  });
});

test('sanitize: bilinmeyen beceri, bozuk tip ve tutarsız sayılar atılır', () => {
  expect(
    sanitizeVariantStats({
      'matrix:xor': { attempts: 3, correct: 1 },
      'yok:xor': { attempts: 1, correct: 0 },
      'matrix:Büyük': { attempts: 1, correct: 0 },
      'matrix:a:b': { attempts: 1, correct: 0 },
      'pattern:rotate': { attempts: 1, correct: 2 },
      'cubes:count': { attempts: -1, correct: 0 },
      'number:fib': { attempts: 1.5, correct: 0 },
    }),
  ).toEqual({ 'matrix:xor': { attempts: 3, correct: 1 } });
  expect(sanitizeVariantStats(null)).toEqual({});
  expect(sanitizeVariantStats([1, 2])).toEqual({});
  expect(fromRows([{ skill: 'matrix', variant: 'xor', attempts: 4, correct: 1 }])).toEqual({ 'matrix:xor': { attempts: 4, correct: 1 } });
});

describe('weakestVariant', () => {
  const ids = ['a', 'b', 'c'];
  test('önce az denenmiş tip', () => {
    const s = { 'matrix:a': { attempts: 10, correct: 2 }, 'matrix:b': { attempts: 10, correct: 9 }, 'matrix:c': { attempts: 1, correct: 1 } };
    expect(weakestVariant(s, 'matrix', mulberry32(1), ids)).toBe('c');
  });
  test('hepsi denenmişse başarısı en düşük tip', () => {
    const s = { 'matrix:a': { attempts: 10, correct: 8 }, 'matrix:b': { attempts: 10, correct: 3 }, 'matrix:c': { attempts: 10, correct: 6 } };
    expect(weakestVariant(s, 'matrix', mulberry32(1), ids)).toBe('b');
  });
  test('az denemede uç oran savrulmaz (Laplace): 1/1 doğru, 7/10 doğrudan daha zayıf sayılmaz', () => {
    const s = { 'matrix:a': { attempts: 2, correct: 2 }, 'matrix:b': { attempts: 10, correct: 5 } };
    expect(weakestVariant(s, 'matrix', mulberry32(1), ['a', 'b'])).toBe('b');
  });
  test('tek tipli beceride seçim yok', () => {
    expect(weakestVariant({}, 'matrix', mulberry32(1), ['a'])).toBeNull();
  });
});

test('weakVariants: yeterince denenmiş ve %60 altı, en zayıftan', () => {
  const s = {
    'matrix:a': { attempts: 10, correct: 2 },
    'matrix:b': { attempts: 10, correct: 5 },
    'pattern:c': { attempts: 3, correct: 0 }, // az deneme
    'cubes:d': { attempts: 10, correct: 9 },
  };
  expect(weakVariants(s).map((w) => w.variant)).toEqual(['a', 'b']);
});
