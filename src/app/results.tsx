import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarIcon } from '@/components/HomeIcons';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Badge, Button, Card } from '@/components/ui';
import { useReduceMotion } from '@/components/useReduceMotion';
import { STOP_COUNT } from '@/core/adventure';
import type { ExamOutcome } from '@/core/exam';
import {
  TOPIC_TEST_LENGTH,
  resultTitle,
  starTitle,
  type Stars,
  type TopicOutcome,
} from '@/core/topicTest';
import { testsForSkill, UNLOCK_STARS } from '@/core/topicTests';
import { SKILL_LABELS } from '@/core/types';
import { useProgress } from '@/state/progress';
import { useTests } from '@/state/tests';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const MASCOT_HAPPY = require('@/assets/images/maskot-sevinc.png');
const MASCOT_CHEER = require('@/assets/images/maskot-teselli.png');
/** Başarı oranı yüksekse sevinen, değilse teselli eden (başparmak) maskot. */
const mascotFor = (ratio: number) => (ratio >= 0.6 ? MASCOT_HAPPY : MASCOT_CHEER);

function encouragement(correct: number, total: number): {
  badge: string;
  tone: 'success' | 'primary' | 'accent';
  text: string;
} {
  if (total === 0) {
    return {
      badge: 'Tekrar dene',
      tone: 'accent',
      text: 'Henüz cevap verilmedi. Hazır olduğunda yeniden başlayabilirsin!',
    };
  }
  const ratio = correct / total;
  if (ratio >= 0.8) {
    return {
      badge: 'Çok iyi iş',
      tone: 'success',
      text: 'Çok dikkatli çözdün, harika bir çalışma oldu.',
    };
  }
  if (ratio >= 0.5) {
    return {
      badge: 'Güzel ilerleme',
      tone: 'primary',
      text: 'Güzel gidiyorsun. Her denemede biraz daha rahat çözeceksin.',
    };
  }
  return {
    badge: 'İyi deneme',
    tone: 'accent',
    text: 'Her soru seni biraz daha güçlendirir. Devam ettikçe çok gelişeceksin.',
  };
}

function TopicResults({ outcome }: { outcome: TopicOutcome }) {
  const { width } = useLayout();
  const { tests } = useTests();
  // Numaralı testte: kilidi açıldıysa sıradaki test öne çıkar (DECISIONS #8).
  const ordered = outcome.testId ? testsForSkill(tests, outcome.skill) : [];
  const nextTest = ordered[ordered.findIndex((t) => t.id === outcome.testId) + 1];
  const canContinue = Boolean(outcome.testId && nextTest && outcome.complete && outcome.stars >= UNLOCK_STARS);
  const retryParams = outcome.testId ? { test: outcome.testId } : { topic: outcome.skill };
  const narrow = width < 420;
  const tiny = width < 380;
  const reduceMotion = useReduceMotion();

  const [star0Scale] = useState(() => new Animated.Value(1));
  const [star0Opacity] = useState(() => new Animated.Value(1));
  const [star1Scale] = useState(() => new Animated.Value(1));
  const [star1Opacity] = useState(() => new Animated.Value(1));
  const [star2Scale] = useState(() => new Animated.Value(1));
  const [star2Opacity] = useState(() => new Animated.Value(1));
  const [recordScale] = useState(() => new Animated.Value(1));
  const [recordOpacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!outcome.complete) return;

    const stars = [
      { scale: star0Scale, opacity: star0Opacity },
      { scale: star1Scale, opacity: star1Opacity },
      { scale: star2Scale, opacity: star2Opacity },
    ];

    if (reduceMotion) {
      for (const s of stars) {
        s.scale.setValue(1);
        s.opacity.setValue(1);
      }
      recordScale.setValue(1);
      recordOpacity.setValue(1);
      return;
    }

    const starSteps = stars.map((anim, index) => {
      const earned = index < outcome.stars;
      anim.scale.setValue(earned ? 0.25 : 0.85);
      anim.opacity.setValue(0);
      return Animated.parallel([
        Animated.spring(anim.scale, {
          toValue: 1,
          bounciness: earned ? 14 : 4,
          speed: earned ? 12 : 18,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(anim.opacity, {
          toValue: 1,
          duration: earned ? 200 : 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
    });

    const animations: Animated.CompositeAnimation[] = [Animated.stagger(130, starSteps)];

    if (outcome.newRecord) {
      recordScale.setValue(0.75);
      recordOpacity.setValue(0);
      animations.push(
        Animated.sequence([
          Animated.delay(outcome.stars * 130 + 80),
          Animated.parallel([
            Animated.spring(recordScale, {
              toValue: 1,
              bounciness: 12,
              speed: 14,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(recordOpacity, {
              toValue: 1,
              duration: 200,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
      );
    } else {
      recordScale.setValue(1);
      recordOpacity.setValue(1);
    }

    const parallel = Animated.parallel(animations);
    parallel.start();
    return () => {
      parallel.stop();
    };
  }, [
    outcome.complete,
    outcome.newRecord,
    outcome.stars,
    recordOpacity,
    recordScale,
    reduceMotion,
    star0Opacity,
    star0Scale,
    star1Opacity,
    star1Scale,
    star2Opacity,
    star2Scale,
  ]);

  const starItems = [
    { key: 'star-0', index: 0, scale: star0Scale, opacity: star0Opacity },
    { key: 'star-1', index: 1, scale: star1Scale, opacity: star1Opacity },
    { key: 'star-2', index: 2, scale: star2Scale, opacity: star2Opacity },
  ];

  const title = resultTitle(outcome);
  const starSize = tiny ? 44 : 52;
  const totalForDisplay = outcome.complete ? TOPIC_TEST_LENGTH : outcome.total;
  const scoreText = `${outcome.correct}/${totalForDisplay} doğru`;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.topicPage, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.topicCard, narrow ? styles.topicCardNarrow : null]}>
          <View style={styles.topicBadgeWrap}>
            <Badge
              label={outcome.testNumber ? `${SKILL_LABELS[outcome.skill]} · Test ${outcome.testNumber}` : SKILL_LABELS[outcome.skill]}
              tone="primary"
            />
          </View>

          <Image
            source={mascotFor(totalForDisplay ? outcome.correct / totalForDisplay : 0)}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={[styles.topicMascot, tiny ? styles.topicMascotSmall : null]}
          />

          <Text
            accessibilityRole="header"
            style={[styles.topicTitle, narrow ? styles.topicTitleNarrow : null]}
          >
            {title}
          </Text>

          {outcome.complete ? (
            <View
              style={styles.topicStarsRow}
              accessible
              accessibilityLabel={`3 yıldızdan ${outcome.stars} yıldız kazandın`}
            >
              {starItems.map((item) => (
                <Animated.View
                  key={item.key}
                  style={[
                    item.index === 1 ? styles.topicStarCenter : null,
                    {
                      opacity: item.opacity,
                      transform: [{ scale: item.scale }],
                    },
                  ]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <StarIcon size={starSize} filled={item.index < outcome.stars} />
                </Animated.View>
              ))}
            </View>
          ) : null}

          {outcome.complete && outcome.newRecord ? (
            <Animated.View
              accessible
              accessibilityLabel="Yeni rekor!"
              style={[
                styles.recordBadge,
                {
                  opacity: recordOpacity,
                  transform: [{ scale: recordScale }],
                },
              ]}
            >
              <StarIcon size={16} filled />
              <Text style={styles.recordBadgeText}>Yeni rekor!</Text>
            </Animated.View>
          ) : null}

          <View
            style={styles.topicScorePill}
            accessible
            accessibilityLabel={`${totalForDisplay} soruda ${outcome.correct} doğru`}
          >
            <Text style={[styles.topicScoreText, tiny ? styles.topicScoreTextSmall : null]}>
              {scoreText}
            </Text>
          </View>

          <View style={styles.topicActions}>
            {canContinue && nextTest ? (
              <Button
                title={`Sonraki test: Test ${nextTest.number}`}
                onPress={() => router.replace({ pathname: '/study', params: { test: nextTest.id } })}
              />
            ) : null}
            <Button
              title="Tekrar dene"
              variant={canContinue ? 'secondary' : undefined}
              onPress={() => router.replace({ pathname: '/study', params: retryParams })}
            />
            <Button
              title="Konulara dön"
              variant="secondary"
              onPress={() => router.dismissTo('/')}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Serbest çalışmanın kısa sonucu: kaç doğru + sıradaki hedef; tek dokunuşla çalışmaya dönülür. */
function StudyResults({ answers }: { answers: { correct: boolean }[] }) {
  const { width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  const correct = answers.filter((a) => a.correct).length;
  const mood = encouragement(correct, answers.length);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.topicPage, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.topicCard, narrow ? styles.topicCardNarrow : null]}>
          <Image
            source={mascotFor(answers.length ? correct / answers.length : 0)}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={[styles.topicMascot, tiny ? styles.topicMascotSmall : null]}
          />
          <Text accessibilityRole="header" style={[styles.topicTitle, narrow ? styles.topicTitleNarrow : null]}>
            Çalışma bitti!
          </Text>
          <Badge label={mood.badge} tone={mood.tone} />
          {answers.length > 0 ? (
            <View
              style={styles.topicScorePill}
              accessible
              accessibilityLabel={`${answers.length} soruda ${correct} doğru`}
            >
              <Text style={[styles.topicScoreText, tiny ? styles.topicScoreTextSmall : null]}>
                {`${correct} / ${answers.length} doğru`}
              </Text>
            </View>
          ) : (
            <Text style={styles.studyNext}>{mood.text}</Text>
          )}
          <View style={styles.topicActions}>
            <Button
              title="Devam et"
              onPress={() => router.replace('/study')}
            />
            <Button title="Ana sayfa" variant="secondary" onPress={() => router.dismissTo('/')} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Deneme sonucu (Plus tarzı): yıldızlar, doğru ve başarı kartları, Cevaplarıma bak / Denemelere dön. */
function ExamResults({ outcome }: { outcome: ExamOutcome }) {
  const { width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  const percent = outcome.total ? Math.round((outcome.correct / outcome.total) * 100) : 0;
  const showRecord = outcome.newRecord && outcome.previousBest >= 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.topicPage, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.topicCard, narrow ? styles.topicCardNarrow : null]}>
          <Image
            source={mascotFor(percent / 100)}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={[styles.topicMascot, tiny ? styles.topicMascotSmall : null]}
          />
          <Text style={styles.examName}>{outcome.deneme}. Deneme</Text>
          <Text accessibilityRole="header" style={[styles.topicTitle, narrow ? styles.topicTitleNarrow : null]}>
            {starTitle(outcome.stars)}
          </Text>
          <View style={styles.topicStarsRow} accessible accessibilityLabel={`3 yıldızdan ${outcome.stars} yıldız kazandın`}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={i === 1 ? styles.topicStarCenter : null}>
                <StarIcon size={tiny ? 44 : 52} filled={i < outcome.stars} />
              </View>
            ))}
          </View>
          {showRecord ? (
            <View style={styles.recordBadge} accessible accessibilityLabel="Yeni rekor!">
              <StarIcon size={16} filled />
              <Text style={styles.recordBadgeText}>Yeni rekor!</Text>
            </View>
          ) : null}
          <View style={styles.statRow}>
            <View style={styles.stat} accessible accessibilityLabel={`${outcome.total} soruda ${outcome.correct} doğru`}>
              <Text style={styles.statIcon}>✅</Text>
              <Text style={styles.statValue}>{`${outcome.correct}/${outcome.total}`}</Text>
              <Text style={styles.statLabel}>Doğru</Text>
            </View>
            <View style={styles.stat} accessible accessibilityLabel={`Başarı yüzde ${percent}`}>
              <Text style={styles.statIcon}>📈</Text>
              <Text style={styles.statValue}>{`%${percent}`}</Text>
              <Text style={styles.statLabel}>Başarı</Text>
            </View>
          </View>
          <View style={styles.topicActions}>
            <Button title="Cevaplarıma bak" onPress={() => router.push('/exam-review')} />
            <Button title="Denemelere dön" variant="secondary" onPress={() => router.dismissTo('/')} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function stopEncouragement(stars: Stars): string {
  switch (stars) {
    case 3:
      return 'Mükemmel!';
    case 2:
      return 'Harika!';
    case 1:
      return 'Güzel iş!';
    case 0:
      return 'Devam et, her durak seni güçlendirir!';
  }
}

/** Macera yolu durak sonucu: yıldızlar ve teşvik, doğru/yanlış sayısı gösterilmez. */
function StopResults({ stop }: { stop: { n: number; stars: Stars } }) {
  const { width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  const reduceMotion = useReduceMotion();

  const [star0Scale] = useState(() => new Animated.Value(1));
  const [star0Opacity] = useState(() => new Animated.Value(1));
  const [star1Scale] = useState(() => new Animated.Value(1));
  const [star1Opacity] = useState(() => new Animated.Value(1));
  const [star2Scale] = useState(() => new Animated.Value(1));
  const [star2Opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const stars = [
      { scale: star0Scale, opacity: star0Opacity },
      { scale: star1Scale, opacity: star1Opacity },
      { scale: star2Scale, opacity: star2Opacity },
    ];

    if (reduceMotion) {
      for (const s of stars) {
        s.scale.setValue(1);
        s.opacity.setValue(1);
      }
      return;
    }

    const starSteps = stars.map((anim, index) => {
      const earned = index < stop.stars;
      anim.scale.setValue(earned ? 0.25 : 0.85);
      anim.opacity.setValue(0);
      return Animated.parallel([
        Animated.spring(anim.scale, {
          toValue: 1,
          bounciness: earned ? 14 : 4,
          speed: earned ? 12 : 18,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(anim.opacity, {
          toValue: 1,
          duration: earned ? 200 : 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
    });

    const anim = Animated.stagger(130, starSteps);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [
    reduceMotion,
    star0Opacity,
    star0Scale,
    star1Opacity,
    star1Scale,
    star2Opacity,
    star2Scale,
    stop.stars,
  ]);

  const starItems = [
    { key: 'star-0', index: 0, scale: star0Scale, opacity: star0Opacity },
    { key: 'star-1', index: 1, scale: star1Scale, opacity: star1Opacity },
    { key: 'star-2', index: 2, scale: star2Scale, opacity: star2Opacity },
  ];
  const starSize = tiny ? 44 : 52;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.topicPage, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.topicCard, narrow ? styles.topicCardNarrow : null]}>
          <Image
            source={mascotFor(stop.stars / 3)}
            contentFit="contain"
            accessible
            accessibilityLabel="Bilsem maskotu"
            style={[styles.topicMascot, tiny ? styles.topicMascotSmall : null]}
          />

          <Text
            accessibilityRole="header"
            style={[styles.topicTitle, narrow ? styles.topicTitleNarrow : null]}
          >
            {`${stop.n}. durak tamamlandı!`}
          </Text>

          <View
            style={styles.topicStarsRow}
            accessible
            accessibilityLabel={`3 yıldızdan ${stop.stars} yıldız kazandın`}
          >
            {starItems.map((item) => (
              <Animated.View
                key={item.key}
                style={[
                  item.index === 1 ? styles.topicStarCenter : null,
                  {
                    opacity: item.opacity,
                    transform: [{ scale: item.scale }],
                  },
                ]}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <StarIcon size={starSize} filled={item.index < stop.stars} />
              </Animated.View>
            ))}
          </View>

          <Text style={styles.stopEncouragement}>{stopEncouragement(stop.stars)}</Text>

          <View style={styles.topicActions}>
            {stop.n < STOP_COUNT ? (
              <Button
                title="Sonraki durak"
                onPress={() =>
                  router.replace({ pathname: '/study', params: { stop: String(stop.n + 1) } })
                }
              />
            ) : null}
            <Button
              title="Haritaya dön"
              variant="secondary"
              onPress={() => router.dismissTo('/')}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function Results() {
  const { lastSession } = useProgress();
  if (!lastSession) return <Redirect href="/" />;
  if (lastSession.topic) return <TopicResults outcome={lastSession.topic} />;
  if (lastSession.exam) return <ExamResults outcome={lastSession.exam} />;
  if (lastSession.stop) return <StopResults stop={lastSession.stop} />;
  return <StudyResults answers={lastSession.answers} />;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  studyNext: { ...T.body, color: C.muted, textAlign: 'center' },
  stopEncouragement: {
    ...T.heading,
    color: C.muted,
    textAlign: 'center',
  },
  topicPage: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.lg,
    paddingBottom: S.xl,
  },
  topicCard: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
    gap: S.md,
  },
  topicCardNarrow: {
    padding: S.md + 4,
    gap: S.md,
  },
  topicBadgeWrap: {
    alignItems: 'center',
  },
  topicMascot: {
    width: 120,
    height: 120,
  },
  topicMascotSmall: {
    width: 96,
    height: 96,
  },
  topicTitle: {
    ...T.title,
    textAlign: 'center',
  },
  topicTitleNarrow: {
    fontSize: 23,
    lineHeight: 31,
  },
  topicStarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: S.md,
    paddingVertical: S.xs,
  },
  topicStarCenter: {
    marginBottom: 8,
  },
  recordBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.xs,
    backgroundColor: C.warmSoft,
    borderWidth: 2,
    borderColor: C.warm,
    borderRadius: R.pill,
    paddingHorizontal: S.md,
    paddingVertical: 6,
  },
  recordBadgeText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: C.warmText,
  },
  topicScorePill: {
    backgroundColor: C.primarySoft,
    borderRadius: R.lg,
    paddingHorizontal: S.lg,
    paddingVertical: S.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicScoreText: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: C.primary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  topicScoreTextSmall: {
    fontSize: 21,
    lineHeight: 27,
  },
  topicActions: {
    width: '100%',
    gap: S.sm,
    marginTop: S.xs,
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  examName: { ...T.caption, fontWeight: '700' },
  statRow: { flexDirection: 'row', gap: S.sm, width: '100%' },
  stat: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.md,
    gap: 2,
  },
  statIcon: { fontSize: 26 },
  statValue: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  statLabel: { ...T.caption },
});
