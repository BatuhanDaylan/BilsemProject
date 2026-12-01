import { generateQuestion } from './generators';
import { shuffle } from './random';
import { SKILLS, type Question, type Rng } from './types';

export const EXAM_SECONDS = 15 * 60;

/** Deneme: her beceriden zorluk 1-5 birer soru (20 soru), karışık sırada. */
export const buildExam = (rng: Rng): Question[] =>
  shuffle(rng, SKILLS.flatMap((skill) => [1, 2, 3, 4, 5].map((d) => generateQuestion(rng, skill, d))));
