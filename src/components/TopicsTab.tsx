import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORIES, CATEGORY_LABELS, CATEGORY_SKILLS, type Category } from '@/core/categories';
import { HOME_CATEGORY_SHORT_LABELS } from '@/core/homeSummary';
import { TOPIC_INFO } from '@/core/topicInfo';
import { isTopicVisible, topicProgress } from '@/core/topicTest';
import { testsProgress } from '@/core/topicTests';
import { SKILL_LABELS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';
import { useProgress } from '@/state/progress';
import { useTests } from '@/state/tests';

import { CategoryIcon, StarIcon } from './HomeIcons';
import { C, R, S, SHADOW, T, useLayout } from './theme';
import { Card } from './ui';
import { useReduceMotion } from './useReduceMotion';

export type TopicsTabProps = {
  landscape: boolean;
  narrow: boolean;
  onOpenTopic: (skill: Skill) => void;
};

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const STAR_SLOTS = [1, 2, 3] as const;

const CATEGORY_CARD_THEMES: Record<Category, { bg: string; border: string }> = {
  logic: { bg: C.primarySoft, border: '#D7CCFF' },
  perception: { bg: C.accentSoft, border: '#B4E3E5' },
  spatial: { bg: C.warmSoft, border: '#F3CF96' },
  memory: { bg: C.successBg, border: '#B7E4CA' },
  verbalNumeric: { bg: C.surface, border: C.borderStrong },
};

function chunkSkills(skills: readonly Skill[], columns: number): Skill[][] {
  const rows: Skill[][] = [];
  for (let i = 0; i < skills.length; i += columns) {
    rows.push(skills.slice(i, i + columns));
  }
  return rows;
}

export function TopicsTab({ landscape, narrow, onOpenTopic }: TopicsTabProps) {
  const { width } = useLayout();
  const bank = useBank();
  const { topicStars, testResults } = useProgress();
  const { tests } = useTests();
  const reduceMotion = useReduceMotion();
  const [activeCategory, setActiveCategory] = useState<Category>('logic');
  const [gridOpacity] = useState(() => new Animated.Value(1));
  const [gridShiftY] = useState(() => new Animated.Value(0));

  const categorySections = CATEGORIES.map((category) => ({
    category,
    skills: CATEGORY_SKILLS[category].filter((skill) => isTopicVisible(skill, bank)),
  })).filter((section) => section.skills.length > 0);

  // Numaralı testler yüklendiyse ilerleme testlerden (DECISIONS #8), yoksa eski konu yıldızlarından.
  const visibleSkills = categorySections.flatMap((sec) => sec.skills);
  const byTests = tests.length ? testsProgress(visibleSkills, tests, testResults) : null;
  const progress = byTests ?? topicProgress(visibleSkills, topicStars);
  const progressPct = progress.max > 0 ? (progress.earned / progress.max) * 100 : 0;

  const activeSection =
    categorySections.find((sec) => sec.category === activeCategory) ?? categorySections[0];
  const effectiveActiveCategory: Category = activeSection ? activeSection.category : 'logic';
  const activeSkills = activeSection ? activeSection.skills : [];
  const theme = CATEGORY_CARD_THEMES[effectiveActiveCategory];

  // Yatay kısa kartlar: telefonda tek sütun liste, geniş ekranda 2 sütun.
  const columns = width >= 700 ? 2 : 1;
  const rows = chunkSkills(activeSkills, columns);

  useEffect(() => {
    if (reduceMotion) {
      gridOpacity.setValue(1);
      gridShiftY.setValue(0);
      return;
    }
    gridOpacity.setValue(0.35);
    gridShiftY.setValue(8);
    const anim = Animated.parallel([
      Animated.timing(gridOpacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(gridShiftY, {
        toValue: 0,
        speed: 22,
        bounciness: 4,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [effectiveActiveCategory, gridOpacity, gridShiftY, reduceMotion]);

  return (
    <View style={styles.root}>
      <Card style={[styles.headCard, narrow ? styles.headCardNarrow : null]}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`${progress.max} yıldızdan ${progress.earned} yıldız, ${progress.total} konudan ${progress.completed} konu tamamlandı`}
          accessibilityValue={{ min: 0, max: progress.max, now: progress.earned }}
          style={styles.progressInner}
        >
          <View style={styles.progressTop}>
            <StarIcon size={18} filled />
            <Text style={styles.progressStars}>
              {progress.earned} / {progress.max}
            </Text>
            <Text style={styles.progressSub} numberOfLines={1}>
              · {progress.completed} / {progress.total} konu tamamlandı
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>

        <View style={styles.categoryPills}>
          {categorySections.map(({ category }) => {
            const selected = category === effectiveActiveCategory;
            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={CATEGORY_LABELS[category]}
                onPress={() => setActiveCategory(category)}
                style={({ pressed }) => [
                  styles.categoryPill,
                  selected ? styles.categoryPillSolid : null,
                  pressed ? styles.pillPressed : null,
                ]}
              >
                <View
                  style={[styles.categoryIconWrap, selected ? styles.categoryIconWrapOn : null]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  <CategoryIcon category={category} size={18} />
                </View>
                <Text
                  style={[styles.categoryPillText, selected ? styles.categoryPillTextOn : null]}
                  numberOfLines={1}
                >
                  {HOME_CATEGORY_SHORT_LABELS[category]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {activeSection ? (
        <Animated.View
          style={[
            styles.gridSection,
            { opacity: gridOpacity, transform: [{ translateY: gridShiftY }] },
          ]}
        >
          <Text accessibilityRole="header" style={styles.categoryHeading}>
            {CATEGORY_LABELS[effectiveActiveCategory]} · {activeSkills.length} konu
          </Text>

          <View style={styles.grid}>
            {rows.map((row, rowIndex) => {
              const emptySlots = columns - row.length;
              return (
                <View key={`${effectiveActiveCategory}-row-${rowIndex}`} style={styles.gridRow}>
                  {row.map((skill) => {
                    const stars = topicStars[skill] ?? 0;
                    const testStars = byTests?.bySkill[skill];
                    const hasTests = Boolean(testStars && testStars.max > 0);
                    return (
                      <Pressable
                        key={skill}
                        accessibilityRole="button"
                        accessibilityLabel={`${SKILL_LABELS[skill]}, ${TOPIC_INFO[skill].rule}, ${
                          hasTests && testStars ? `${testStars.max} yıldızdan ${testStars.stars}` : `${stars} / 3`
                        } yıldız, konuyu aç`}
                        onPress={() => onOpenTopic(skill)}
                        style={({ pressed }) => [
                          styles.topicCard,
                          { backgroundColor: theme.bg, borderColor: theme.border },
                          pressed ? styles.topicCardPressed : null,
                        ]}
                      >
                        <View
                          style={styles.iconCircle}
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                        >
                          <CategoryIcon category={effectiveActiveCategory} size={24} />
                        </View>

                        <View style={styles.topicText}>
                          <Text style={styles.topicTitle} numberOfLines={1}>
                            {SKILL_LABELS[skill]}
                          </Text>
                          <Text style={styles.topicRule} numberOfLines={1}>
                            {TOPIC_INFO[skill].rule}
                          </Text>
                        </View>

                        <View
                          style={styles.starsRow}
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          {hasTests && testStars ? (
                            <>
                              <StarIcon size={15} filled={testStars.stars > 0} />
                              <Text style={styles.testStarsText}>{`${testStars.stars}/${testStars.max}`}</Text>
                            </>
                          ) : (
                            STAR_SLOTS.map((slot) => <StarIcon key={slot} size={15} filled={slot <= stars} />)
                          )}
                        </View>
                      </Pressable>
                    );
                  })}

                  {emptySlots > 0
                    ? Array.from({ length: emptySlots }, (_, idx) => (
                        <View key={`spacer-${idx}`} style={styles.cardSpacer} />
                      ))
                    : null}
                </View>
              );
            })}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  testStarsText: { fontSize: 13, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  root: {
    width: '100%',
    gap: S.md,
  },
  headCard: {
    gap: S.sm + 2,
    paddingVertical: S.md,
  },
  headCardNarrow: {
    padding: S.md,
  },
  progressInner: {
    gap: 6,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
  },
  progressStars: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    color: C.warmText,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    borderRadius: R.pill,
    backgroundColor: C.warmSoft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.warm,
  },
  progressSub: {
    ...T.caption,
    flexShrink: 1,
  },
  categoryPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.xs + 2,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs + 2,
    minHeight: 44,
    maxWidth: '100%',
    paddingHorizontal: S.sm + 2,
    paddingVertical: S.xs,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  categoryPillSolid: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  categoryIconWrap: {
    width: 24,
    height: 24,
    borderRadius: R.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIconWrapOn: {
    backgroundColor: C.card,
  },
  categoryPillText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: C.text,
    flexShrink: 1,
  },
  categoryPillTextOn: {
    color: C.primaryText,
  },
  pillPressed: {
    transform: [{ scale: 0.97 }],
  },
  gridSection: {
    width: '100%',
    gap: S.sm + 2,
  },
  categoryHeading: {
    ...T.label,
    fontWeight: '800',
    color: C.text,
    paddingHorizontal: 2,
  },
  grid: {
    width: '100%',
    gap: S.sm,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: S.sm,
  },
  topicCard: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm + 2,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: S.sm + 2,
    paddingVertical: S.sm,
    ...SHADOW.card,
  },
  topicCardPressed: {
    transform: [{ scale: 0.98 }, { translateY: 1 }],
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: R.pill,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  topicText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  topicTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    color: C.text,
  },
  topicRule: {
    ...T.caption,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  cardSpacer: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
  },
});
