import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T } from '@/components/theme';
import { Button } from '@/components/ui';
import { buildExam, EXAM_SECONDS } from '@/core/exam';
import { formatClock } from '@/core/format';
import { mulberry32 } from '@/core/random';
import { useBank } from '@/state/bank';
import { useProgress, type Answer } from '@/state/progress';

/** Deneme: her beceriden 5 soru, süreli, soru başına geri bildirim yok (gerçek sınav gibi). */
export default function Exam() {
  const { record, setLastSession } = useProgress();
  const bank = useBank();
  const [questions] = useState(() => buildExam(mulberry32(Date.now() >>> 0), bank));
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(EXAM_SECONDS);
  const answers = useRef<Answer[]>([]);
  const finished = useRef(false);

  const finish = (timedOut = false) => {
    if (finished.current) return;
    finished.current = true;
    setLastSession({ mode: 'exam', answers: answers.current, timedOut });
    router.replace('/results');
  };

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left <= 0) finish(true);
  });

  const onDone = (correct: boolean) => {
    const q = questions[index];
    const a = { skill: q.skill, difficulty: q.difficulty, correct };
    record(a, 'exam');
    answers.current.push(a);
    if (index + 1 >= questions.length) finish();
    else setIndex(index + 1);
  };

  const lowTime = left < 60;

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>
          Soru {index + 1} / {questions.length}
        </Text>
        <View style={[styles.timerPill, lowTime && styles.timerPillLow]}>
          <Text style={[styles.timer, lowTime && styles.timerLow]}>{formatClock(left)}</Text>
        </View>
        <Button title="Bitir" variant="ghost" onPress={() => (answers.current.length ? finish() : router.back())} />
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(index / questions.length) * 100}%` }]} />
      </View>

      <QuestionCard key={questions[index].id} question={questions[index]} feedback={false} onDone={onDone} />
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
    paddingVertical: S.xs,
    ...SHADOW.card,
  },
  title: {
    ...T.label,
    fontVariant: ['tabular-nums'],
  },
  timerPill: {
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.pill,
    paddingHorizontal: S.md,
    paddingVertical: 4,
  },
  timerPillLow: {
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  timer: {
    ...T.heading,
    fontVariant: ['tabular-nums'],
  },
  timerLow: {
    color: C.danger,
  },
  track: {
    height: 12,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.primary,
  },
});
