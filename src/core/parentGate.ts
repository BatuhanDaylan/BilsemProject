import { pick } from './random';
import type { Rng } from './types';

/*
 * Veli kapısı: veli paneli, çıkış ve çocuk ekleme gibi yetişkin işlemlerinden önce sorulan çarpma.
 * Hedef kitle hızlı düşünen 1-3. sınıf çocukları → ezberlenebilir çarpımlar (10/11/12 ve 5'in katları) hariç
 * iki basamaklı × tek basamaklı aralık seçilir.
 */
const LEFT_FACTORS = [13, 14, 16, 17, 18, 19, 21, 22, 23, 24, 26, 27, 28, 29] as const;
const RIGHT_FACTORS = [6, 7, 8, 9] as const;

export type GateQuestion = { a: number; b: number; answer: number; text: string };

export function makeGateQuestion(rng: Rng, previous?: GateQuestion): GateQuestion {
  for (let i = 0; i < 12; i++) {
    const a = pick(rng, LEFT_FACTORS);
    const b = pick(rng, RIGHT_FACTORS);
    if (!previous || a !== previous.a || b !== previous.b) {
      return { a, b, answer: a * b, text: `${a} × ${b} = ?` };
    }
  }
  const idx = previous ? LEFT_FACTORS.indexOf(previous.a as (typeof LEFT_FACTORS)[number]) : -1;
  const a = LEFT_FACTORS[(idx + 1) % LEFT_FACTORS.length];
  const b = previous?.b ?? RIGHT_FACTORS[0];
  return { a, b, answer: a * b, text: `${a} × ${b} = ?` };
}

export const checkGateAnswer = (q: GateQuestion, input: string) => {
  const digits = input.trim();
  return /^\d+$/.test(digits) && Number(digits) === q.answer;
};

export const GATE_MAX_FAILURES = 3;
export const GATE_LOCKOUT_MS = 30_000;

export type GateAttemptState = { failures: number; lockedUntil: number | null };

export const INITIAL_GATE_ATTEMPTS: GateAttemptState = { failures: 0, lockedUntil: null };

export function getLockoutRemainingMs(state: GateAttemptState, now: number): number {
  return state.lockedUntil !== null && state.lockedUntil > now ? state.lockedUntil - now : 0;
}

export function getLockoutRemainingSeconds(state: GateAttemptState, now: number): number {
  return Math.ceil(getLockoutRemainingMs(state, now) / 1000);
}

export function isGateLocked(state: GateAttemptState, now: number): boolean {
  return getLockoutRemainingMs(state, now) > 0;
}

export function recordGateFailure(state: GateAttemptState, now: number): GateAttemptState {
  if (isGateLocked(state, now)) return state;
  const base = state.lockedUntil !== null && state.lockedUntil <= now ? 0 : state.failures;
  const failures = base + 1;
  if (failures >= GATE_MAX_FAILURES) {
    return { failures, lockedUntil: now + GATE_LOCKOUT_MS };
  }
  return { failures, lockedUntil: null };
}

let gateAttempts: GateAttemptState = INITIAL_GATE_ATTEMPTS;

export const getGateAttempts = (): GateAttemptState => gateAttempts;

export const recordGateFailureInMemory = (now: number): GateAttemptState => {
  gateAttempts = recordGateFailure(gateAttempts, now);
  return gateAttempts;
};

export const resetGateAttempts = (): void => {
  gateAttempts = INITIAL_GATE_ATTEMPTS;
};

export const PARENT_VERIFICATION_TTL_MS = 5 * 60 * 1000;

let verifiedUntil: number | null = null;

export const markParentVerified = (now: number): void => {
  verifiedUntil = now + PARENT_VERIFICATION_TTL_MS;
};

export const isParentVerified = (now: number): boolean => verifiedUntil !== null && now < verifiedUntil;

export const clearParentVerification = (): void => {
  verifiedUntil = null;
};

/**
 * Kısa süreli çocuk ekleme izni: zaten kapılı bir yerden (Çocuk değiştir penceresi veya "Kim çalışıyor?")
 * `/child-add` ekranına geçilirken verilir; veli paneli onayından (`verifiedUntil`) tamamen bağımsızdır.
 */
export const CHILD_ADD_GRANT_TTL_MS = 2 * 60 * 1000;

let childAddGrantUntil: number | null = null;

export const grantChildAdd = (now: number): void => {
  childAddGrantUntil = now + CHILD_ADD_GRANT_TTL_MS;
};

export const hasChildAddGrant = (now: number): boolean =>
  childAddGrantUntil !== null && now < childAddGrantUntil;

export const clearChildAddGrant = (): void => {
  childAddGrantUntil = null;
};
