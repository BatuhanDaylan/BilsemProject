import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T } from '@/components/theme';
import { Badge, Button, Difficulty } from '@/components/ui';
import type { Profile } from '@/core/adaptive';
import { nextQuestion } from '@/core/next';
import { mulberry32 } from '@/core/random';
import { currentStreak } from '@/core/streak';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';
import { useProgress, type Answer } from '@/state/progress';

function streakBadgeLabel(streak: number): string | null {
  if (streak < 3) return null;
  if (streak >= 10) return `Muhteşem! ${streak} üst üste!`;
  if (streak >= 5) return `Harika! ${streak} üst üste!`;
  return `${streak} doğru üst üste!`;
}

/** Uyarlanan çalışma: her cevaptan sonra yetenek güncellenir, sıradaki soru ona göre seçilir. */
export default function Study() {
  const { focus: focusParam } = useLocalSearchParams<{ focus?: string }>();
  const focus = SKILLS.find((s) => s === focusParam) as Skill | undefined;
  const { profile, record, setLastSession } = useProgress();
  const [rng] = useState(() => mulberry32(Date.now() >>> 0));

  const bank = useBank();
  const [recent] = useState<string[]>(() => []); // yakın zamanda gösterilen banka soruları
  const next = (p: Profile) => nextQuestion(rng, p, bank, recent, focus);
  const [question, setQuestion] = useState(() => next(profile));
  const [answers, setAnswers] = useState<Answer[]>([]);

  const onDone = (correct: boolean) => {
    const a = { skill: question.skill, difficulty: question.difficulty, correct };
    const updated = record(a, 'study');
    setAnswers((prev) => [...prev, a]);
    setQuestion(next(updated));
  };

  const finish = () => {
    if (!answers.length) return router.back();
    setLastSession({ mode: 'study', answers });
    router.replace('/results');
  };

  const correctCount = answers.filter((a) => a.correct).length;
  const streakLabel = streakBadgeLabel(currentStreak(answers));

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <View style={styles.meta}>
          <View style={styles.skillRow}>
            <Text style={styles.skill}>{SKILL_LABELS[question.skill]}</Text>
            {focus ? <Badge label="Odak" tone="accent" /> : null}
          </View>
          <Difficulty level={question.difficulty} />
        </View>

        <View style={styles.right}>
          {streakLabel ? <Badge label={streakLabel} tone="success" /> : null}
          <Badge label={`${correctCount} / ${answers.length} doğru`} tone="primary" />
          <Button title="Bitir" variant="ghost" onPress={finish} />
        </View>
      </View>

      {/* Sayaç: aynı banka sorusu üst üste gelse de kart sıfırlansın (yoksa önceki cevapta takılır). */}
      <QuestionCard key={`${answers.length}-${question.id}`} question={question} feedback onDone={onDone} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: S.md,
    paddingTop: S.sm,
    paddingBottom: S.sm,
    gap: S.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
    ...SHADOW.card,
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  skill: {
    ...T.label,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    flexShrink: 1,
    gap: S.xs,
  },
});
