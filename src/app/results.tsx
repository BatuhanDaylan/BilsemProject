import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { SKILL_LABELS, SKILLS } from '@/core/types';
import { useProgress } from '@/state/progress';

function encouragement(correct: number, total: number): {
  badge: string;
  tone: 'success' | 'primary' | 'accent';
  text: string;
} {
  const ratio = total > 0 ? correct / total : 0;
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
  const { landscape } = useLayout();
  if (!lastSession) return <Redirect href="/" />;

  const { answers, mode, timedOut } = lastSession;
  const correct = answers.filter((a) => a.correct).length;
  const weak = weakestSkill(profile);
  const mood = encouragement(correct, answers.length);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, landscape && styles.row]}>
        <View style={styles.col}>
          <View style={styles.hero}>
            <Image
              source={require('@/assets/images/maskot.jpg')}
              contentFit="contain"
              accessibilityLabel="Bilsem maskotu"
              style={styles.mascot}
            />
            <View style={styles.bubble}>
              <View style={styles.bubbleHead}>
                <Text style={styles.title}>{mode === 'exam' ? 'Deneme bitti' : 'Çalışma bitti'}</Text>
                <Badge label={mood.badge} tone={mood.tone} />
              </View>
              <Text style={styles.bubbleText}>{mood.text}</Text>
              {timedOut ? <Text style={styles.timedOut}>Süre dolduğu için deneme tamamlandı.</Text> : null}
            </View>
          </View>

          <Card style={styles.scoreCard}>
            <View style={styles.scoreWrap}>
              <Text style={styles.score}>
                {correct} / {answers.length}
              </Text>
              <Text style={styles.scoreLabel}>doğru cevap</Text>
            </View>

            <View style={styles.breakdown}>
              {SKILLS.map((s) => {
                const mine = answers.filter((a) => a.skill === s);
                if (!mine.length) return null;
                return (
                  <View key={s} style={styles.line}>
                    <Text style={styles.label}>{SKILL_LABELS[s]}</Text>
                    <Text style={styles.lineStat}>
                      {mine.filter((a) => a.correct).length} / {mine.length}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>
        </View>

        <Card style={styles.col}>
          <ScreenTitle title="Beceri haritan" subtitle="Gelişimini buradan takip edebilirsin." />
          <SkillBars profile={profile} highlight={weak} />
          <View style={styles.actions}>
            {weak ? (
              <Button
                title={`${SKILL_LABELS[weak]} çalış`}
                onPress={() => router.replace({ pathname: '/study', params: { focus: weak } })}
              />
            ) : null}
            <Button title="Ana sayfa" variant="secondary" onPress={() => router.replace('/')} />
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
    gap: S.lg,
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 1080,
    width: '100%',
    alignSelf: 'center',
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
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  mascot: {
    width: 104,
    height: 104,
  },
  bubble: {
    flex: 1,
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
    ...T.heading,
  },
  bubbleText: {
    ...T.body,
    color: C.muted,
  },
  timedOut: {
    ...T.caption,
    color: C.warm,
    fontWeight: '600',
  },
  scoreCard: {
    gap: S.md,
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
    gap: S.xs,
    borderTopWidth: 1.5,
    borderTopColor: C.border,
    paddingTop: S.md,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: {
    ...T.label,
  },
  lineStat: {
    ...T.label,
    color: C.muted,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    gap: S.sm,
    marginTop: S.xs,
  },
});
