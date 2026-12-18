import { newProfile, type Profile } from '../adaptive';
import { CATEGORIES, CATEGORY_SKILLS, categoryOf } from '../categories';
import {
  buildHomeSummary,
  HOME_CATEGORY_SHORT_LABELS,
  MAX_STARS_PER_CATEGORY,
  starsForMastery,
} from '../homeSummary';
import { SKILL_LABELS } from '../types';

describe('starsForMastery', () => {
  test.each<[number, number, 0 | 1 | 2 | 3]>([
    [90, 0, 0],
    [80, -1, 0],
    [0, 1, 1],
    [44.9, 2, 1],
    [45, 2, 2],
    [74.9, 5, 2],
    [75, 5, 3],
    [100, 10, 3],
  ])('ortalama=%p, deneme=%p -> %p yıldız', (avg, attempts, expected) => {
    expect(starsForMastery(avg, attempts)).toBe(expected);
  });
});

describe('buildHomeSummary', () => {
  test('boş profil ve bankSize=0: 5 kart, 0 yıldız, verbal gizli, hoş geldin mesajı', () => {
    const summary = buildHomeSummary(newProfile(), 0);

    expect(summary.cards.map((c) => c.category)).toEqual(CATEGORIES);
    expect(summary.cards).toHaveLength(5);
    expect(summary.earnedStars).toBe(0);
    expect(summary.maxStars).toBe(5 * MAX_STARS_PER_CATEGORY);
    expect(summary.maxStars).toBe(15);
    expect(summary.totalAttempts).toBe(0);
    expect(summary.totalCorrect).toBe(0);
    expect(summary.accuracyPercent).toBeNull();
    expect(summary.discoveredSkills).toBe(0);
    expect(summary.totalVisibleSkills).toBe(28);
    expect(summary.weakSkill).toBeNull();
    expect(summary.recommendedCategory).toBeNull();
    expect(summary.mascotMessage).toBe('Hadi birlikte başlayalım! Bugün oynamaya hazır mısın?');

    for (const card of summary.cards) {
      expect(card.shortLabel).toBe(HOME_CATEGORY_SHORT_LABELS[card.category]);
      expect(card.stars).toBe(0);
      expect(card.attemptedSkills).toBe(0);
      expect(card.totalAttempts).toBe(0);
      expect(card.recommended).toBe(false);
    }

    const verbalNumeric = summary.cards.find((c) => c.category === 'verbalNumeric')!;
    expect(verbalNumeric.visibleSkills).toBe(1);

    const logic = summary.cards.find((c) => c.category === 'logic')!;
    expect(logic.visibleSkills).toBe(CATEGORY_SKILLS.logic.length);
  });

  test('boş profil ve bankSize=5: verbal görünür olur (visibleSkills=2)', () => {
    const summary = buildHomeSummary(newProfile(), 5);
    const verbalNumeric = summary.cards.find((c) => c.category === 'verbalNumeric')!;

    expect(verbalNumeric.visibleSkills).toBe(2);
    expect(verbalNumeric.attemptedSkills).toBe(0);
    expect(verbalNumeric.stars).toBe(0);
    expect(summary.totalCorrect).toBe(0);
    expect(summary.accuracyPercent).toBeNull();
    expect(summary.discoveredSkills).toBe(0);
    expect(summary.totalVisibleSkills).toBe(29);
  });

  test('kısmi ilerleme (<2 beceride ≥3 deneme): öneri yok, teşvik mesajı, denenmemiş beceriler ortalamayı seyreltmez', () => {
    const profile: Profile = {
      ...newProfile(),
      // logic kategorisinde 6 beceri var; yalnızca 1 tanesi yüksek ustalıkla denenmiş (%80 -> 3 yıldız)
      pattern: { ability: 4.5, attempts: 4, correct: 4 },
      // spatial kategorisinde 2 deneme (<3) ve orta ustalık (%50 -> 2 yıldız)
      rotation: { ability: 3.0, attempts: 2, correct: 1 },
    };

    const summary = buildHomeSummary(profile, 0);

    expect(summary.weakSkill).toBeNull();
    expect(summary.recommendedCategory).toBeNull();
    expect(summary.mascotMessage).toBe('Harika gidiyorsun! Birkaç soru daha çözelim mi?');
    expect(summary.totalAttempts).toBe(6);

    const logic = summary.cards.find((c) => c.category === 'logic')!;
    expect(logic.attemptedSkills).toBe(1);
    expect(logic.totalAttempts).toBe(4);
    expect(logic.stars).toBe(3);
    expect(logic.recommended).toBe(false);

    const spatial = summary.cards.find((c) => c.category === 'spatial')!;
    expect(spatial.attemptedSkills).toBe(1);
    expect(spatial.totalAttempts).toBe(2);
    expect(spatial.stars).toBe(2);
    expect(spatial.recommended).toBe(false);

    expect(summary.earnedStars).toBe(5);
  });

  test('≥2 beceride ≥3 deneme: en zayıf beceri ve önerilen kategori seçilir, maskot mesajı beceriyi anar', () => {
    const profile: Profile = {
      ...newProfile(),
      pattern: { ability: 4.5, attempts: 5, correct: 4 }, // mastery 80 -> 3 yıldız (logic)
      memory: { ability: 1.5, attempts: 4, correct: 1 }, // mastery 20 -> 1 yıldız (memory, en zayıf)
      number: { ability: 3.0, attempts: 3, correct: 2 }, // mastery 50 -> 2 yıldız (verbalNumeric)
    };

    const summary = buildHomeSummary(profile, 5);

    expect(summary.weakSkill).toBe('memory');
    expect(summary.recommendedCategory).toBe(categoryOf('memory'));
    expect(summary.mascotMessage).toBe(
      `Bugün biraz ${SKILL_LABELS.memory} çalışalım mı? Birlikte çok iyi gideceğiz.`,
    );

    const recommendedCards = summary.cards.filter((c) => c.recommended);
    expect(recommendedCards).toHaveLength(1);
    expect(recommendedCards[0].category).toBe('memory');

    for (const card of summary.cards) {
      expect(card.recommended).toBe(card.category === 'memory');
    }

    const sumStars = summary.cards.reduce((sum, c) => sum + c.stars, 0);
    expect(summary.earnedStars).toBe(sumStars);
    expect(summary.earnedStars).toBe(6);
    expect(summary.totalAttempts).toBe(12);
  });

  test('bankSize=0 ve verbal 0 denemeyken verbal zayıf beceri seçilmez', () => {
    const profile: Profile = {
      ...newProfile(),
      pattern: { ability: 4.0, attempts: 4, correct: 4 },
      number: { ability: 2.5, attempts: 3, correct: 2 },
      verbal: { ability: 0.5, attempts: 0, correct: 0 },
    };

    const summary = buildHomeSummary(profile, 0);

    expect(summary.weakSkill).toBe('number');
    expect(summary.recommendedCategory).toBe('verbalNumeric');
    const verbalNumeric = summary.cards.find((c) => c.category === 'verbalNumeric')!;
    expect(verbalNumeric.visibleSkills).toBe(1);
    expect(verbalNumeric.attemptedSkills).toBe(1);
  });

  test('bankSize=0 iken geçmiş verbal denemeleri kartta görünür ama oynanamayan verbal önerilmez; bankSize>0 olunca önerilir', () => {
    const profile: Profile = {
      ...newProfile(),
      pattern: { ability: 4.0, attempts: 4, correct: 4 },
      memory: { ability: 2.0, attempts: 3, correct: 1 },
      verbal: { ability: 0.8, attempts: 5, correct: 0 },
    };

    const offlineSummary = buildHomeSummary(profile, 0);

    expect(offlineSummary.weakSkill).toBe('memory');
    expect(offlineSummary.recommendedCategory).toBe('memory');
    expect(offlineSummary.mascotMessage).toBe(
      `Bugün biraz ${SKILL_LABELS.memory} çalışalım mı? Birlikte çok iyi gideceğiz.`,
    );
    const offlineVerbalNumeric = offlineSummary.cards.find((c) => c.category === 'verbalNumeric')!;
    expect(offlineVerbalNumeric.visibleSkills).toBe(2);
    expect(offlineVerbalNumeric.attemptedSkills).toBe(1);
    expect(offlineVerbalNumeric.totalAttempts).toBe(5);
    expect(offlineVerbalNumeric.stars).toBe(1);
    expect(offlineVerbalNumeric.recommended).toBe(false);
    expect(offlineSummary.totalVisibleSkills).toBe(29);
    expect(offlineSummary.discoveredSkills).toBe(3);
    expect(offlineSummary.totalAttempts).toBe(12);
    expect(offlineSummary.totalCorrect).toBe(5);
    expect(offlineSummary.accuracyPercent).toBe(42);

    const onlineSummary = buildHomeSummary(profile, 5);

    expect(onlineSummary.weakSkill).toBe('verbal');
    expect(onlineSummary.recommendedCategory).toBe('verbalNumeric');
    expect(onlineSummary.mascotMessage).toBe(
      `Bugün biraz ${SKILL_LABELS.verbal} çalışalım mı? Birlikte çok iyi gideceğiz.`,
    );
    const onlineVerbalNumeric = onlineSummary.cards.find((c) => c.category === 'verbalNumeric')!;
    expect(onlineVerbalNumeric.visibleSkills).toBe(2);
    expect(onlineVerbalNumeric.recommended).toBe(true);
  });

  test('profil özet alanları: karışık ilerleme (5/10 = %50, 2 keşfedilen beceri) ve yuvarlama (2/3 = %67)', () => {
    const mixedProfile: Profile = {
      ...newProfile(),
      pattern: { ability: 3.5, attempts: 4, correct: 3 },
      memory: { ability: 2.0, attempts: 6, correct: 2 },
    };

    const mixedSummary = buildHomeSummary(mixedProfile, 0);
    expect(mixedSummary.totalAttempts).toBe(10);
    expect(mixedSummary.totalCorrect).toBe(5);
    expect(mixedSummary.accuracyPercent).toBe(50);
    expect(mixedSummary.discoveredSkills).toBe(2);
    expect(mixedSummary.totalVisibleSkills).toBe(28);

    const roundingProfile: Profile = {
      ...newProfile(),
      number: { ability: 3.0, attempts: 3, correct: 2 },
    };

    const roundingSummary = buildHomeSummary(roundingProfile, 5);
    expect(roundingSummary.totalAttempts).toBe(3);
    expect(roundingSummary.totalCorrect).toBe(2);
    expect(roundingSummary.accuracyPercent).toBe(67);
    expect(roundingSummary.discoveredSkills).toBe(1);
    expect(roundingSummary.totalVisibleSkills).toBe(29);
  });
});
