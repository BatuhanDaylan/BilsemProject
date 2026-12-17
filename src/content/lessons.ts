import type { Skill } from '../core/types';

/** Konu anlatımı kayan kartı; içerik eklendiğinde `LESSONS` altına konu bazında eklenir. */
export type LessonSlide = { title: string; text: string };

/** Konu anlatımı içerik kaydı (şimdilik boş; içerik hazır olunca doldurulur). */
export const LESSONS: Partial<Record<Skill, LessonSlide[]>> = {};
