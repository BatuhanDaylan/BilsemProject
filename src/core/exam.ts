import { generateQuestion } from './generators';
import { shuffle } from './random';
import { SKILLS, type Question, type Rng } from './types';

export const EXAM_SECONDS = 20 * 60; // 6 beceri × 5 = 30 soru

/** Deneme: her beceriden zorluk 1-5 birer soru, karışık sırada. */
export const buildExam = (rng: Rng): Question[] =>
  shuffle(rng, SKILLS.flatMap((skill) => [1, 2, 3, 4, 5].map((d) => generateQuestion(rng, skill, d))));
