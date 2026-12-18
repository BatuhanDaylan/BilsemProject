import {
  CHILD_ADD_GRANT_TTL_MS,
  GATE_LOCKOUT_MS,
  GATE_MAX_FAILURES,
  INITIAL_GATE_ATTEMPTS,
  PARENT_VERIFICATION_TTL_MS,
  checkGateAnswer,
  clearChildAddGrant,
  clearParentVerification,
  getGateAttempts,
  getLockoutRemainingMs,
  getLockoutRemainingSeconds,
  grantChildAdd,
  hasChildAddGrant,
  isGateLocked,
  isParentVerified,
  makeGateQuestion,
  markParentVerified,
  recordGateFailure,
  recordGateFailureInMemory,
  resetGateAttempts,
} from '../parentGate';
import { mulberry32 } from '../random';

describe('veli kapısı: soru üretimi ve cevap doğrulama', () => {
  test('iki basamaklı × tek basamaklı aralıkta, ezberlenebilir çarpımlar hariç soru üretir', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const q = makeGateQuestion(mulberry32(seed));
      expect(q.a).toBeGreaterThanOrEqual(13);
      expect(q.a).toBeLessThanOrEqual(29);
      expect(q.a % 5).not.toBe(0);
      expect(q.b).toBeGreaterThanOrEqual(6);
      expect(q.b).toBeLessThanOrEqual(9);
      expect(q.answer).toBe(q.a * q.b);
      expect(q.text).toBe(`${q.a} × ${q.b} = ?`);
      seen.add(q.text);
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('yeni soru öncekiyle aynı olmaz (sabit RNG dahil)', () => {
    const first = makeGateQuestion(() => 0);
    const second = makeGateQuestion(() => 0, first);
    expect(second.a !== first.a || second.b !== first.b).toBe(true);

    let prev = makeGateQuestion(mulberry32(1));
    for (let i = 2; i <= 50; i++) {
      const next = makeGateQuestion(mulberry32(i), prev);
      expect(next.a !== prev.a || next.b !== prev.b).toBe(true);
      prev = next;
    }
  });

  test('cevap: boşluklu tam sayı kabul; negatif, ondalık, harf ve boş girdi ret', () => {
    const q = { a: 18, b: 8, answer: 144, text: '18 × 8 = ?' };
    expect(checkGateAnswer(q, '144')).toBe(true);
    expect(checkGateAnswer(q, ' 144 ')).toBe(true);
    expect(checkGateAnswer(q, '145')).toBe(false);
    expect(checkGateAnswer(q, '')).toBe(false);
    expect(checkGateAnswer(q, '   ')).toBe(false);
    expect(checkGateAnswer(q, '-144')).toBe(false);
    expect(checkGateAnswer(q, '144.0')).toBe(false);
    expect(checkGateAnswer(q, '144a')).toBe(false);
    expect(checkGateAnswer(q, '+144')).toBe(false);
    expect(checkGateAnswer(q, 'abc')).toBe(false);
  });
});

describe('veli kapısı: deneme kilidi ve kalan süre', () => {
  beforeEach(() => {
    resetGateAttempts();
  });

  test('art arda 3 yanlışta 30 sn kilitlenir, önceki denemeler kilitlemez', () => {
    const t0 = 1_000_000;
    const s1 = recordGateFailure(INITIAL_GATE_ATTEMPTS, t0);
    expect(s1).toEqual({ failures: 1, lockedUntil: null });
    expect(isGateLocked(s1, t0)).toBe(false);

    const s2 = recordGateFailure(s1, t0 + 500);
    expect(s2).toEqual({ failures: 2, lockedUntil: null });
    expect(isGateLocked(s2, t0 + 500)).toBe(false);

    const tLock = t0 + 1_000;
    const s3 = recordGateFailure(s2, tLock);
    expect(s3.failures).toBe(GATE_MAX_FAILURES);
    expect(s3.lockedUntil).toBe(tLock + GATE_LOCKOUT_MS);
    expect(isGateLocked(s3, tLock)).toBe(true);
    expect(getLockoutRemainingMs(s3, tLock)).toBe(GATE_LOCKOUT_MS);
    expect(getLockoutRemainingSeconds(s3, tLock)).toBe(30);

    // Kilit süresince kalan süre azalır, ek yanlış kilidi uzatmaz
    expect(getLockoutRemainingMs(s3, tLock + 5_200)).toBe(24_800);
    expect(getLockoutRemainingSeconds(s3, tLock + 5_200)).toBe(25);
    expect(recordGateFailure(s3, tLock + 5_200)).toBe(s3);

    // Süre dolunca kilit açılır ve sayaç sıfırlanır
    const tExpiry = tLock + GATE_LOCKOUT_MS;
    expect(isGateLocked(s3, tExpiry)).toBe(false);
    expect(getLockoutRemainingMs(s3, tExpiry)).toBe(0);
    expect(getLockoutRemainingSeconds(s3, tExpiry)).toBe(0);

    const afterExpiry = recordGateFailure(s3, tExpiry);
    expect(afterExpiry).toEqual({ failures: 1, lockedUntil: null });
    expect(isGateLocked(afterExpiry, tExpiry)).toBe(false);
  });

  test('bellek-içi deneme durumu sıfırlanabilir', () => {
    const t0 = 2_000_000;
    recordGateFailureInMemory(t0);
    recordGateFailureInMemory(t0 + 100);
    const locked = recordGateFailureInMemory(t0 + 200);
    expect(isGateLocked(locked, t0 + 200)).toBe(true);
    expect(getGateAttempts()).toEqual(locked);

    resetGateAttempts();
    expect(getGateAttempts()).toEqual(INITIAL_GATE_ATTEMPTS);
    expect(isGateLocked(getGateAttempts(), t0 + 200)).toBe(false);
  });
});

describe('veli kapısı: bellek-içi doğrulama süresi', () => {
  beforeEach(() => {
    clearParentVerification();
  });

  test('5 dk boyunca doğrulanmış sayılır, süre bitince ve temizlenince düşer', () => {
    const t0 = 5_000_000;
    expect(isParentVerified(t0)).toBe(false);

    markParentVerified(t0);
    expect(isParentVerified(t0)).toBe(true);
    expect(isParentVerified(t0 + PARENT_VERIFICATION_TTL_MS - 1)).toBe(true);
    expect(isParentVerified(t0 + PARENT_VERIFICATION_TTL_MS)).toBe(false);

    markParentVerified(t0);
    clearParentVerification();
    expect(isParentVerified(t0 + 100)).toBe(false);
  });
});

describe('veli kapısı: kısa süreli çocuk ekleme izni', () => {
  beforeEach(() => {
    clearChildAddGrant();
    clearParentVerification();
  });

  test('izin yokken false, grant sonrası TTL süresince true, sınırda ve temizlenince false', () => {
    const t0 = 8_000_000;
    expect(hasChildAddGrant(t0)).toBe(false);

    grantChildAdd(t0);
    expect(hasChildAddGrant(t0)).toBe(true);
    expect(hasChildAddGrant(t0 + CHILD_ADD_GRANT_TTL_MS - 1)).toBe(true);
    expect(hasChildAddGrant(t0 + CHILD_ADD_GRANT_TTL_MS)).toBe(false);

    grantChildAdd(t0);
    clearChildAddGrant();
    expect(hasChildAddGrant(t0 + 100)).toBe(false);
  });

  test('çocuk ekleme izni veli paneli onayından bağımsızdır', () => {
    const t0 = 9_000_000;
    grantChildAdd(t0);
    expect(hasChildAddGrant(t0)).toBe(true);
    expect(isParentVerified(t0)).toBe(false);

    clearChildAddGrant();
    markParentVerified(t0);
    expect(isParentVerified(t0)).toBe(true);
    expect(hasChildAddGrant(t0)).toBe(false);
  });
});
