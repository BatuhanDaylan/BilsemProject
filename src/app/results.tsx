import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_SKILLS } from '@/core/categories';
import { SKILL_LABELS } from '@/core/types';
import { useProgress } from '@/state/progress';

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

export default function Results() {
  const { profile, lastSession } = useProgress();
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  if (!lastSession) return <Redirect href="/" />;

  const { answers, mode, timedOut } = lastSession;
  const correct = answers.filter((a) => a.correct).length;
  const weak = weakestSkill(profile);
  const mood = encouragement(correct, answers.length);
  const categoryBreakdown = CATEGORIES.map((category) => {
    const items = CATEGORY_SKILLS[category]
      .map((skill) => {
        const mine = answers.filter((a) => a.skill === skill);
        if (!mine.length) return null;
        const mineCorrect = mine.filter((a) => a.correct).length;
        return { skill, correct: mineCorrect, total: mine.length };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
    if (!items.length) return null;
    const catCorrect = items.reduce((sum, item) => sum + item.correct, 0);
    const catTotal = items.reduce((sum, item) => sum + item.total, 0);
    return { category, items, correct: catCorrect, total: catTotal };
  }).filter((group): group is NonNullable<typeof group> => group !== null);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          narrow && styles.pageNarrow,
          landscape && styles.row,
        ]}
      >
        <View style={[styles.col, landscape && styles.colLandscape]}>
          <View style={styles.hero}>
            <Image
              source={require('@/assets/images/maskot.jpg')}
              contentFit="contain"
              accessible
              accessibilityLabel="Bilsem maskotu"
              style={[styles.mascot, tiny && styles.mascotSmall]}
            />
            <View style={styles.bubble}>
              <View style={styles.bubbleHead}>
                <Text style={styles.title}>{mode === 'exam' ? 'Deneme bitti!' : 'Çalışma bitti!'}</Text>
                <Badge label={mood.badge} tone={mood.tone} />
              </View>
              <Text style={styles.bubbleText}>{mood.text}</Text>
              {timedOut ? (
                <View style={styles.timedOutBox}>
                  <Text style={styles.timedOut}>Süre dolduğu için deneme tamamlandı.</Text>
                </View>
              ) : null}
            </View>
          </View>

          <Card style={[styles.scoreCard, narrow && styles.scoreCardNarrow]}>
            {answers.length === 0 ? (
              <View style={styles.emptyScore}>
                <Text style={styles.emptyTitle}>Bu oturumda henüz soru çözülmedi.</Text>
                <Text style={styles.emptySub}>
                  Hazır olduğunda yeni bir çalışma veya deneme başlatabilirsin.
                </Text>
              </View>
            ) : (
              <>
                <View
                  style={styles.scoreWrap}
                  accessible
                  accessibilityLabel={`${answers.length} soruda ${correct} doğru cevap`}
                >
                  <Text style={styles.score}>
                    {correct} / {answers.length}
                  </Text>
                  <Text style={styles.scoreLabel}>doğru cevap</Text>
                </View>

                <View style={styles.breakdown}>
                  {categoryBreakdown.map((group) => (
                    <View key={group.category} style={styles.catGroup}>
                      <View
                        style={styles.catHeader}
                        accessible
                        accessibilityRole="header"
                        accessibilityLabel={`${CATEGORY_LABELS[group.category]}: ${group.total} soruda ${group.correct} doğru`}
                      >
                        <Text style={styles.catTitle}>{CATEGORY_LABELS[group.category]}</Text>
                        <Text style={styles.catStat}>{`${group.correct}/${group.total} doğru`}</Text>
                      </View>
                      {group.items.map((item) => (
                        <View
                          key={item.skill}
                          style={styles.line}
                          accessible
                          accessibilityLabel={`${SKILL_LABELS[item.skill]}: ${item.total} soruda ${item.correct} doğru`}
                        >
                          <Text style={styles.label}>{SKILL_LABELS[item.skill]}</Text>
                          <Text style={styles.lineStat}>
                            {item.correct} / {item.total}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </>
            )}
          </Card>
        </View>

        <Card style={[styles.col, landscape && styles.colLandscape]}>
          <ScreenTitle title="Beceri haritan" subtitle="Gelişimini buradan takip edebilirsin." />
          <SkillBars profile={profile} highlight={weak} />
          <View style={styles.actions}>
            {weak ? (
              <Button
                title={`${SKILL_LABELS[weak]} çalış`}
                onPress={() => router.replace({ pathname: '/study', params: { focus: weak } })}
              />
            ) : null}
            <Button
              title="Ana sayfa"
              variant={weak ? 'secondary' : 'primary'}
              onPress={() => router.replace('/')}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.lg,
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  col: {
    flex: 1,
    gap: S.md,
    maxWidth: 520,
    alignSelf: 'center',
    width: '100%',
  },
  colLandscape: {
    flexBasis: 0,
    minWidth: 0,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  mascot: {
    width: 104,
    height: 104,
    flexShrink: 0,
  },
  mascotSmall: {
    width: 88,
    height: 88,
  },
  bubble: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.card,
    borderRadius: R.xl,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.md,
    gap: S.xs,
    ...SHADOW.card,
  },
  bubbleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  title: {
    ...T.title,
    flexShrink: 1,
  },
  bubbleText: {
    ...T.body,
    color: C.muted,
  },
  timedOutBox: {
    backgroundColor: C.warmSoft,
    borderWidth: 1.5,
    borderColor: C.warm,
    borderRadius: R.md,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
    marginTop: 2,
  },
  timedOut: {
    ...T.caption,
    color: C.text,
    fontWeight: '600',
  },
  scoreCard: {
    gap: S.md,
  },
  scoreCardNarrow: {
    padding: S.md,
  },
  emptyScore: {
    alignItems: 'center',
    paddingVertical: S.md,
    gap: S.xs,
  },
  emptyTitle: {
    ...T.heading,
    textAlign: 'center',
  },
  emptySub: {
    ...T.body,
    color: C.muted,
    textAlign: 'center',
  },
  scoreWrap: {
    alignItems: 'center',
    paddingVertical: S.xs,
  },
  score: {
    fontSize: 54,
    lineHeight: 62,
    fontWeight: '800',
    color: C.primary,
    fontVariant: ['tabular-nums'],
  },
  scoreLabel: {
    ...T.body,
    color: C.muted,
  },
  breakdown: {
    gap: S.md,
    borderTopWidth: 1.5,
    borderTopColor: C.border,
    paddingTop: S.md,
  },
  catGroup: {
    gap: S.xs,
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
    paddingBottom: 2,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  catTitle: {
    ...T.label,
    color: C.primaryDark,
    flexShrink: 1,
    minWidth: 0,
  },
  catStat: {
    ...T.caption,
    fontWeight: '700',
    color: C.primary,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    paddingLeft: S.sm,
    gap: S.sm,
  },
  label: {
    ...T.label,
    flex: 1,
    minWidth: 0,
  },
  lineStat: {
    ...T.label,
    color: C.muted,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  actions: {
    gap: S.sm,
    marginTop: S.xs,
  },
});
