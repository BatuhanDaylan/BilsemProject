import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuestionCard } from '@/components/QuestionCard';
import { C } from '@/components/theme';
import { Button, Difficulty } from '@/components/ui';
import type { Profile } from '@/core/adaptive';
import { nextQuestion } from '@/core/next';
import { mulberry32 } from '@/core/random';
import { SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';
import { useProgress, type Answer } from '@/state/progress';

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

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.skill}>
            {SKILL_LABELS[question.skill]}
            {focus ? ' · odak çalışma' : ''}
          </Text>
          <Difficulty level={question.difficulty} />
        </View>
        <Text style={styles.count}>
          {answers.filter((a) => a.correct).length} / {answers.length} doğru
        </Text>
        <Button title="Bitir" variant="ghost" onPress={finish} />
      </View>
      {/* Sayaç: aynı banka sorusu üst üste gelse de kart sıfırlansın (yoksa önceki cevapta takılır). */}
      <QuestionCard key={`${answers.length}-${question.id}`} question={question} feedback onDone={onDone} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  skill: { fontSize: 18, fontWeight: '700', color: C.text },
  count: { fontSize: 17, color: C.muted },
});
