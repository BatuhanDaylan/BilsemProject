import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { CategoryIcon, PlayIcon, StarIcon } from '@/components/HomeIcons';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { TestList } from '@/components/TestList';
import { Card } from '@/components/ui';
import { useReduceMotion } from '@/components/useReduceMotion';
import { FEATURES, hasLesson } from '@/config/features';
import { LESSONS } from '@/content/lessons';
import { CATEGORY_LABELS, categoryOf, type Category } from '@/core/categories';
import { TOPIC_INFO } from '@/core/topicInfo';
import { isTopicVisible, TOPIC_TEST_LENGTH } from '@/core/topicTest';
import { skillStars, testsForSkill } from '@/core/topicTests';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';
import { useProgress } from '@/state/progress';
import { useTests } from '@/state/tests';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const STAR_SLOTS = [1, 2, 3] as const;

const CATEGORY_HERO_THEMES: Record<Category, { bg: string; border: string }> = {
  logic: { bg: C.primarySoft, border: '#D7CCFF' },
  perception: { bg: C.accentSoft, border: '#B4E3E5' },
  spatial: { bg: C.warmSoft, border: '#F3CF96' },
  memory: { bg: C.successBg, border: '#B7E4CA' },
  verbalNumeric: { bg: C.surface, border: C.borderStrong },
};

export default function Topic() {
  const { skill: skillParam } = useLocalSearchParams<{ skill?: string }>();
  const skill = SKILLS.find((s) => s === skillParam);
  const bank = useBank();
  if (!skill || !isTopicVisible(skill, bank)) return <Redirect href="/" />;
  return <TopicScreen skill={skill} />;
}

function TopicScreen({ skill }: { skill: Skill }) {
  const { width } = useLayout();
  const narrow = width < 380;
  const reduceMotion = useReduceMotion();
  const { topicStars, testResults } = useProgress();
  const { tests } = useTests();
  // Numaralı testler (DECISIONS #8); yüklenmediyse (ilk açılış çevrimdışı) eski tek konu testi.
  const ordered = testsForSkill(tests, skill);
  const hasTests = ordered.length > 0;
  const total = skillStars(ordered, testResults);

  const category = categoryOf(skill);
  const heroTheme = CATEGORY_HERO_THEMES[category];
  const info = TOPIC_INFO[skill];
  const bestStars = topicStars[skill] ?? 0;
  const showLesson = hasLesson(FEATURES, skill, LESSONS);

  const [heroScale] = useState(() => new Animated.Value(1));
  const [heroOpacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      heroScale.setValue(1);
      heroOpacity.setValue(1);
      return;
    }
    heroScale.setValue(0.9);
    heroOpacity.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(heroScale, {
        toValue: 1,
        bounciness: 10,
        speed: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [heroOpacity, heroScale, reduceMotion]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Geri"
              onPress={handleBack}
              style={({ pressed }) => [styles.backButton, pressed ? styles.backButtonPressed : null]}
            >
              <Svg
                width={22}
                height={22}
                viewBox="0 0 24 24"
                fill="none"
                accessibilityElementsHidden
                importantForAccessibility="no"
              >
                <Path
                  d="M15 5L8 12L15 19"
                  stroke={C.text}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Pressable>

            <View style={styles.topTitleWrap}>
              <Text accessibilityRole="header" style={styles.topTitle} numberOfLines={2}>
                {SKILL_LABELS[skill]}
              </Text>
              <Text style={styles.topCategory} numberOfLines={1}>
                {CATEGORY_LABELS[category]}
              </Text>
            </View>
          </View>

          <Animated.View
            style={[
              styles.heroBox,
              narrow ? styles.heroBoxNarrow : null,
              {
                backgroundColor: heroTheme.bg,
                borderColor: heroTheme.border,
                opacity: heroOpacity,
                transform: [{ scale: heroScale }],
              },
            ]}
          >
            <View
              style={styles.heroBubbleLeft}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <View
              style={styles.heroBubbleRight}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <View
              style={[styles.heroIconCircle, narrow ? styles.heroIconCircleNarrow : null]}
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              <CategoryIcon category={category} size={narrow ? 64 : 72} />
            </View>
          </Animated.View>

          <Card style={[styles.detailCard, narrow ? styles.detailCardNarrow : null]}>
            <View style={styles.copyBlock}>
              <Text style={[styles.rule, narrow ? styles.ruleNarrow : null]}>{info.rule}</Text>
              <Text style={styles.description}>{info.description}</Text>
            </View>

            <View style={[styles.infoRow, narrow ? styles.infoRowNarrow : null]}>
              <View
                style={[styles.infoBox, narrow ? styles.infoBoxNarrow : null]}
                accessible
                accessibilityLabel={hasTests ? `${ordered.length} test, her biri ${TOPIC_TEST_LENGTH} soru` : `${TOPIC_TEST_LENGTH} soru`}
              >
                <Text style={styles.infoLabel}>Test</Text>
                <Text
                  style={[styles.infoValue, narrow ? styles.infoValueNarrow : null]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {hasTests ? `${ordered.length} test` : `${TOPIC_TEST_LENGTH} soru`}
                </Text>
              </View>

              <View
                style={[styles.infoBox, narrow ? styles.infoBoxNarrow : null]}
                accessible
                accessibilityLabel="Süre serbest, süre sınırı yok"
              >
                <Text style={styles.infoLabel}>Süre</Text>
                <Text
                  style={[styles.infoValue, narrow ? styles.infoValueNarrow : null]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  Serbest
                </Text>
              </View>

              {hasTests ? (
                <View
                  style={[styles.infoBox, narrow ? styles.infoBoxNarrow : null]}
                  accessible
                  accessibilityLabel={`${total.max} yıldızdan ${total.stars} yıldız`}
                >
                  <Text style={styles.infoLabel}>Yıldız</Text>
                  <Text
                    style={[styles.infoValue, narrow ? styles.infoValueNarrow : null]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {`${total.stars}/${total.max}`}
                  </Text>
                </View>
              ) : (
              <View
                style={[styles.infoBox, narrow ? styles.infoBoxNarrow : null]}
                accessible
                accessibilityLabel={
                  bestStars > 0 ? `En iyi: ${bestStars} / 3 yıldız` : 'En iyi: Yeni'
                }
              >
                <Text style={styles.infoLabel}>En iyi</Text>
                {bestStars > 0 ? (
                  <View
                    style={styles.bestStarsRow}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    {STAR_SLOTS.map((slot) => (
                      <StarIcon key={slot} size={narrow ? 15 : 17} filled={slot <= bestStars} />
                    ))}
                  </View>
                ) : (
                  <Text
                    style={[styles.infoValueNew, narrow ? styles.infoValueNarrow : null]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    Yeni
                  </Text>
                )}
              </View>
              )}
            </View>

            <View style={styles.actions}>
              {showLesson ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Önce öğren"
                  style={({ pressed }) => [
                    styles.lessonButton,
                    pressed ? styles.lessonButtonPressed : null,
                  ]}
                >
                  <PlayIcon size={16} color={C.primary} />
                  <Text style={styles.lessonButtonText}>Önce öğren</Text>
                </Pressable>
              ) : null}

              {hasTests ? (
                <>
                  <TestList tests={ordered} results={testResults} theme={heroTheme} />
                  {/* Testler bitse de çalışma sürsün: üreteç + hazır sorular, zayıf tipe göre uyarlanır. */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sınırsız pratik"
                    accessibilityHint="Bu konudan sana göre seçilen sorularla süresiz çalış"
                    onPress={() => router.push({ pathname: '/study', params: { focus: skill } })}
                    style={({ pressed }) => [styles.lessonButton, pressed ? styles.lessonButtonPressed : null]}
                  >
                    <PlayIcon size={16} color={C.primary} />
                    <Text style={styles.lessonButtonText}>Sınırsız pratik</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Teste başla"
                  onPress={() => router.push({ pathname: '/study', params: { topic: skill } })}
                  style={({ pressed }) => [styles.ctaButton, pressed ? styles.ctaButtonPressed : null]}
                >
                  <PlayIcon size={18} color={C.primaryText} />
                  <Text style={styles.ctaText}>Teste başla</Text>
                </Pressable>
              )}
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    padding: S.lg,
    paddingBottom: S.xl,
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  container: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: S.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm + 2,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...SHADOW.card,
  },
  backButtonPressed: {
    backgroundColor: C.surface,
    borderBottomWidth: 2,
    transform: [{ scale: 0.96 }, { translateY: 1 }],
  },
  topTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  topTitle: {
    ...T.heading,
    fontWeight: '800',
    color: C.text,
  },
  topCategory: {
    ...T.caption,
    fontWeight: '600',
    color: C.muted,
  },
  heroBox: {
    width: '100%',
    minHeight: 184,
    borderRadius: R.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: S.lg,
    paddingHorizontal: S.md,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  heroBoxNarrow: {
    minHeight: 158,
    paddingVertical: S.md,
  },
  heroBubbleLeft: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: R.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
    top: -32,
    left: -28,
  },
  heroBubbleRight: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: R.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    bottom: -24,
    right: -18,
  },
  heroIconCircle: {
    width: 118,
    height: 118,
    borderRadius: R.pill,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  heroIconCircleNarrow: {
    width: 102,
    height: 102,
  },
  detailCard: {
    gap: S.md + 4,
  },
  detailCardNarrow: {
    padding: S.md,
    gap: S.md,
  },
  copyBlock: {
    gap: S.xs + 2,
    alignItems: 'center',
  },
  rule: {
    ...T.title,
    textAlign: 'center',
  },
  ruleNarrow: {
    fontSize: 22,
    lineHeight: 30,
  },
  description: {
    ...T.body,
    color: C.muted,
    textAlign: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: S.sm,
  },
  infoRowNarrow: {
    gap: S.xs,
  },
  infoBox: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    backgroundColor: C.bg,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.md,
    paddingHorizontal: S.xs + 2,
    paddingVertical: S.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  infoBoxNarrow: {
    paddingHorizontal: 4,
    paddingVertical: S.sm,
  },
  infoLabel: {
    ...T.caption,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: C.muted,
    textAlign: 'center',
  },
  infoValue: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  infoValueNew: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    color: C.primary,
    textAlign: 'center',
  },
  infoValueNarrow: {
    fontSize: 15,
    lineHeight: 20,
  },
  bestStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 22,
  },
  actions: {
    gap: S.sm,
  },
  lessonButton: {
    minHeight: 52,
    backgroundColor: C.card,
    borderColor: C.primary,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRadius: R.lg,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.sm,
    ...SHADOW.card,
  },
  lessonButtonPressed: {
    backgroundColor: C.primarySoft,
    borderBottomWidth: 3,
    transform: [{ scale: 0.98 }, { translateY: 1 }],
  },
  lessonButtonText: {
    color: C.primary,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    flexShrink: 1,
  },
  ctaButton: {
    minHeight: 58,
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderRadius: R.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.sm,
    ...SHADOW.button,
  },
  ctaButtonPressed: {
    backgroundColor: C.primaryDark,
    borderBottomWidth: 3,
    transform: [{ scale: 0.98 }, { translateY: 1 }],
  },
  ctaText: {
    color: C.primaryText,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
    textAlign: 'center',
    flexShrink: 1,
  },
});
