import { masteryPercent, weakestSkill, type Profile } from './adaptive';
import { isSkillVisible } from './bank';
import { CATEGORIES, CATEGORY_SKILLS, categoryOf, type Category } from './categories';
import { BANK_SKILLS, SKILL_LABELS, SKILLS, type Skill } from './types';

export const MAX_STARS_PER_CATEGORY = 3;

export const HOME_CATEGORY_SHORT_LABELS: Record<Category, string> = {
  logic: 'Mantık',
  perception: 'Görsel',
  spatial: 'Uzamsal',
  memory: 'Hafıza',
  verbalNumeric: 'Sayı ve Sözel',
};

export type CategoryCardSummary = {
  category: Category;
  shortLabel: string;
  stars: 0 | 1 | 2 | 3;
  attemptedSkills: number;
  visibleSkills: number;
  totalAttempts: number;
  recommended: boolean;
};

export type HomeSummary = {
  cards: CategoryCardSummary[];
  earnedStars: number;
  maxStars: number;
  totalAttempts: number;
  totalCorrect: number;
  accuracyPercent: number | null;
  discoveredSkills: number;
  totalVisibleSkills: number;
  weakSkill: Skill | null;
  recommendedCategory: Category | null;
  mascotMessage: string;
};

export function starsForMastery(averageMastery: number, totalAttempts: number): 0 | 1 | 2 | 3 {
  if (totalAttempts <= 0) return 0;
  if (averageMastery >= 75) return 3;
  if (averageMastery >= 45) return 2;
  return 1;
}

export function buildHomeSummary(profile: Profile, bankSize: number): HomeSummary {
  const excluded = bankSize > 0 ? [] : BANK_SKILLS;
  const weakSkill = weakestSkill(profile, excluded);
  const recommendedCategory = weakSkill ? categoryOf(weakSkill) : null;

  const cards: CategoryCardSummary[] = CATEGORIES.map((category) => {
    const visible = CATEGORY_SKILLS[category].filter((s) => isSkillVisible(s, bankSize, profile[s].attempts));
    const attempted = visible.filter((s) => profile[s].attempts > 0);
    const catAttempts = attempted.reduce((sum, s) => sum + profile[s].attempts, 0);
    const avgMastery =
      attempted.length > 0
        ? attempted.reduce((sum, s) => sum + masteryPercent(profile[s].ability), 0) / attempted.length
        : 0;
    const stars = starsForMastery(avgMastery, catAttempts);
    const recommended = recommendedCategory === category;

    return {
      category,
      shortLabel: HOME_CATEGORY_SHORT_LABELS[category],
      stars,
      attemptedSkills: attempted.length,
      visibleSkills: visible.length,
      totalAttempts: catAttempts,
      recommended,
    };
  });

  const earnedStars = cards.reduce((sum, c) => sum + c.stars, 0);
  const maxStars = cards.length * MAX_STARS_PER_CATEGORY;
  const totalAttempts = SKILLS.reduce((sum, s) => sum + profile[s].attempts, 0);
  const totalCorrect = SKILLS.reduce((sum, s) => sum + profile[s].correct, 0);
  const accuracyPercent = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  const discoveredSkills = cards.reduce((sum, c) => sum + c.attemptedSkills, 0);
  const totalVisibleSkills = cards.reduce((sum, c) => sum + c.visibleSkills, 0);

  let mascotMessage: string;
  if (weakSkill) {
    mascotMessage = `Bugün biraz ${SKILL_LABELS[weakSkill]} çalışalım mı? Birlikte çok iyi gideceğiz.`;
  } else if (totalAttempts > 0) {
    mascotMessage = 'Harika gidiyorsun! Birkaç soru daha çözelim mi?';
  } else {
    mascotMessage = 'Hadi birlikte başlayalım! Bugün oynamaya hazır mısın?';
  }

  return {
    cards,
    earnedStars,
    maxStars,
    totalAttempts,
    totalCorrect,
    accuracyPercent,
    discoveredSkills,
    totalVisibleSkills,
    weakSkill,
    recommendedCategory,
    mascotMessage,
  };
}
