/** Sondan geriye kesintisiz doğru sayısını döndürür; yanlış seriyi sıfırlar. */
export function currentStreak(answers: { correct: boolean }[]): number {
  let count = 0;
  for (let i = answers.length - 1; i >= 0; i--) {
    if (!answers[i].correct) break;
    count++;
  }
  return count;
}
