import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Difficulty, LoadingState } from '@/components/ui';
import type { Profile } from '@/core/adaptive';
import { CATEGORY_LABELS, isCategory } from '@/core/categories';
import { nextQuestion, parseLevel } from '@/core/next';
import { mulberry32 } from '@/core/random';
import { currentStreak } from '@/core/streak';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';
import { useProgress, type Answer } from '@/state/progress';
import { useSession } from '@/state/session';
import { useSoundSetting } from '@/state/sound';

function streakBadgeLabel(streak: number): string | null {
  if (streak < 3) return null;
  if (streak >= 10) return `Muhteşem! ${streak} üst üste!`;
  if (streak >= 5) return `Harika! ${streak} üst üste!`;
  return `${streak} doğru üst üste!`;
}

/**
 * İlk soru profilden üretilir; çocuk yeni seçildiyse profil yüklenene kadar bekle. Yoksa önceki çocuğun profiliyle
 * soru seçilir ve ilk cevap o profili yeni çocuğa yazar.
 */
export default function Study() {
  const { ready } = useProgress();
  return ready ? (
    <StudySession />
  ) : (
    <SafeAreaView style={styles.page}>
      <LoadingState message="Sorular hazırlanıyor..." />
    </SafeAreaView>
  );
}

/** Uyarlanan çalışma: her cevaptan sonra yetenek güncellenir, sıradaki soru ona göre seçilir. */
function StudySession() {
  const {
    focus: focusParam,
    level: levelParam,
    category: categoryParam,
  } = useLocalSearchParams<{ focus?: string; level?: string; category?: string }>();
  const focus = SKILLS.find((s) => s === focusParam) as Skill | undefined;
  const category = isCategory(categoryParam) ? categoryParam : undefined;
  const level = parseLevel(levelParam);
  const { child } = useSession();
  const sound = useSoundSetting(child?.id, child?.grade);
  const soundOn = sound.loaded && sound.on;
  const { profile, variants, record, setLastSession } = useProgress();
  const [rng] = useState(() => mulberry32(Date.now() >>> 0));

  const bank = useBank();
  const [recent] = useState<string[]>(() => []); // yakın zamanda gösterilen banka soruları
  // Tip istatistiği bir cevap geriden gelebilir (state); pekiştirme için önemsiz.
  const next = (p: Profile) => nextQuestion(rng, p, bank, recent, focus, level, category, variants);
  const [question, setQuestion] = useState(() => next(profile));
  const [answers, setAnswers] = useState<Answer[]>([]);

  const onDone = (correct: boolean) => {
    const a = { skill: question.skill, difficulty: question.difficulty, correct, variant: question.variant };
    const updated = record(a, 'study');
    setAnswers((prev) => [...prev, a]);
    setQuestion(next(updated));
  };

  const finish = () => {
    if (!answers.length) return router.back();
    setLastSession({ mode: 'study', answers });
    router.replace('/results');
  };

  const { width } = useLayout();
  const compact = width < 600;
  const correctCount = answers.filter((a) => a.correct).length;
  const streakLabel = streakBadgeLabel(currentStreak(answers));
  const focusBadge = category ? CATEGORY_LABELS[category] : focus ? 'Odak' : null;

  return (
    <SafeAreaView style={styles.page}>
      {compact ? (
        <View style={[styles.header, styles.headerCompact]}>
          <View style={styles.headerTop}>
            <View style={[styles.skillRow, styles.skillRowCompact]}>
              <Text style={styles.skill}>{SKILL_LABELS[question.skill]}</Text>
              {focusBadge ? <Badge label={focusBadge} tone="accent" /> : null}
              {level ? <Badge label="Sabit seviye" tone="accent" /> : null}
            </View>
            <View style={styles.finishWrap}>
              <Button title="Bitir" variant="ghost" onPress={finish} />
            </View>
          </View>
          <View style={styles.headerBottom}>
            <Difficulty level={question.difficulty} />
            <View style={styles.right}>
              {streakLabel ? <Badge label={streakLabel} tone="success" /> : null}
              <Badge label={`${correctCount} / ${answers.length} doğru`} tone="primary" />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.header}>
          <View style={styles.meta}>
            <View style={styles.skillRow}>
              <Text style={styles.skill}>{SKILL_LABELS[question.skill]}</Text>
              {focusBadge ? <Badge label={focusBadge} tone="accent" /> : null}
              {level ? <Badge label="Sabit seviye" tone="accent" /> : null}
            </View>
            <Difficulty level={question.difficulty} />
          </View>

          <View style={styles.right}>
            {streakLabel ? <Badge label={streakLabel} tone="success" /> : null}
            <Badge label={`${correctCount} / ${answers.length} doğru`} tone="primary" />
            <Button title="Bitir" variant="ghost" onPress={finish} />
          </View>
        </View>
      )}

      {/* Sayaç: aynı banka sorusu üst üste gelse de kart sıfırlansın (yoksa önceki cevapta takılır). */}
      <QuestionCard key={`${answers.length}-${question.id}`} question={question} feedback soundOn={soundOn} onSoundToggle={sound.setOn} onDone={onDone} />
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
  headerCompact: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: S.xs,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.xs,
  },
  headerBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  skillRowCompact: {
    flex: 1,
    minWidth: 0,
  },
  skill: {
    ...T.label,
    flexShrink: 1,
  },
  finishWrap: {
    flexShrink: 0,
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
