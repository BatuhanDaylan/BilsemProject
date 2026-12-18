/**
 * Serbest çalışmada "iki şans" (macera tarzı): ilk yanlışta aynı soruda kalınır (doğru gizli), ikinci yanlışta doğru
 * gösterilir. Kayıt yalnız İLK denemeye göre yapılır (firstTryCorrect): ikinci denemede bulmak doğru sayılmaz.
 */
export const MAX_TRIES = 2;

export type AttemptState = {
  /** Yanlış seçilen kartlar (soluk; tekrar seçilemez). */
  wrong: number[];
  solved: boolean;
  /** İki şans da yanlış: doğru cevap gösterilir. */
  revealed: boolean;
  /** İlk seçim yapılana kadar null. */
  firstTryCorrect: boolean | null;
};

export const initialAttempt: AttemptState = { wrong: [], solved: false, revealed: false, firstTryCorrect: null };

export function isFinished(state: AttemptState): boolean {
  return state.solved || state.revealed;
}

export function pickOption(state: AttemptState, index: number, answerIndex: number): AttemptState {
  if (isFinished(state) || state.wrong.includes(index)) return state;
  const firstTryCorrect = state.firstTryCorrect ?? index === answerIndex;
  if (index === answerIndex) return { ...state, solved: true, firstTryCorrect };
  const wrong = [...state.wrong, index];
  return { ...state, wrong, revealed: wrong.length >= MAX_TRIES, firstTryCorrect };
}
