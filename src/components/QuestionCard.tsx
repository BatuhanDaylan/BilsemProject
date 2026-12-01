import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Choice, Question } from '@/core/types';

import { FigureView } from './FigureView';
import { GridView, Rows, StimulusView } from './StimulusView';
import { C, R, S, SHADOW, T, useLayout } from './theme';
import { Button } from './ui';

function ChoiceContent({ choice, size }: { choice: Choice; size: number }) {
  if (choice.type === 'figure') return <FigureView figure={choice.figure} size={size * 0.7} />;
  if (choice.type === 'number') return <Text style={[styles.num, { fontSize: size * 0.4 }]}>{choice.value}</Text>;
  if (choice.type === 'text')
    return (
      <Text style={[styles.word, { fontSize: Math.min(size * 0.2, 26) }]} numberOfLines={2} adjustsFontSizeToFit>
        {choice.value}
      </Text>
    );
  return <GridView grid={choice.grid} size={size * 0.85} />;
}

/**
 * Tek soru. feedback=true (çalışma): seçince doğru/yanlış gösterir, "Devam" bekler.
 * feedback=false (deneme): seçince hemen onDone. Üst bileşen key={question.id} vermeli.
 */
export function QuestionCard({
  question,
  feedback,
  onDone,
}: {
  question: Question;
  feedback: boolean;
  onDone: (correct: boolean) => void;
}) {
  const { landscape, unit } = useLayout();
  const s = question.stimulus;
  const memorizeMs = s.type === 'memory' ? s.memorizeMs : 0;
  const [memorizing, setMemorizing] = useState(memorizeMs > 0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    if (!memorizeMs) return;
    const t = setTimeout(() => setMemorizing(false), memorizeMs);
    return () => clearTimeout(t);
  }, [memorizeMs]);

  const correct = selected === question.answerIndex;
  const choose = (i: number) => {
    if (selected !== null) return;
    if (!feedback) return onDone(i === question.answerIndex);
    setSelected(i);
  };

  if (memorizing) {
    return (
      <View style={styles.center}>
        <Text style={styles.prompt}>Kutuları aklında tut!</Text>
        <StimulusView stimulus={s} />
        <View style={styles.hintPill}>
          <Text style={styles.hint}>{Math.round(memorizeMs / 1000)} saniye sonra kaybolacak</Text>
        </View>
      </View>
    );
  }

  const optSize = unit * (landscape ? 1.5 : 1.3);
  return (
    // Kaydırılabilir: büyük seçeneklerle kısa ekranlarda "Devam" ekranın altında kesilmesin.
    <ScrollView contentContainerStyle={[styles.body, landscape && { flexDirection: 'row' }]}>
      <View style={[styles.center, landscape && { flex: 1.2 }]}>
        <Text style={styles.prompt}>{question.prompt}</Text>
        {s.type !== 'memory' && <StimulusView stimulus={s} />}
      </View>

      <View style={[styles.center, landscape && { flex: 1 }]}>
        <Rows
          items={question.options}
          perRow={2}
          gap={16}
          render={(o, i) => {
            const reveal = selected !== null;
            const isAnswer = i === question.answerIndex;
            const isWrongPick = reveal && i === selected && !isAnswer;
            const isRightReveal = reveal && isAnswer;
            const isDimmed = reveal && !isAnswer && i !== selected;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Seçenek ${i + 1}`}
                onPress={() => choose(i)}
                style={({ pressed }) => [
                  styles.option,
                  { width: optSize, height: optSize },
                  pressed && !reveal && styles.optionPressed,
                  isRightReveal && styles.optionCorrect,
                  isWrongPick && styles.optionWrong,
                  isDimmed && styles.optionDimmed,
                ]}
              >
                <ChoiceContent choice={o} size={optSize} />
                {isRightReveal ? (
                  <View style={[styles.mark, styles.markCorrect]}>
                    <Text style={styles.markText}>✓</Text>
                  </View>
                ) : null}
                {isWrongPick ? (
                  <View style={[styles.mark, styles.markWrong]}>
                    <Text style={styles.markText}>✕</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          }}
        />

        {selected !== null && (
          <View style={styles.feedbackWrap}>
            <View style={[styles.feedbackBanner, correct ? styles.feedbackCorrect : styles.feedbackWrong]}>
              <Text style={[styles.feedback, { color: correct ? C.success : C.danger }]}>
                {correct ? 'Harika, doğru bildin!' : 'Neredeyse! Doğrusu yeşil olan.'}
              </Text>
            </View>
            <Button title="Devam" onPress={() => onDone(correct)} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: S.lg, paddingBottom: S.lg },
  center: { alignItems: 'center', justifyContent: 'center', gap: 20 },
  prompt: { ...T.heading, fontSize: 22, lineHeight: 30, textAlign: 'center', paddingHorizontal: S.sm },
  hintPill: {
    backgroundColor: C.accentSoft,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.pill,
  },
  hint: { ...T.label, color: C.accent },
  option: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 3,
    borderBottomWidth: 5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  optionPressed: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
    borderBottomWidth: 3,
    transform: [{ scale: 0.97 }],
  },
  optionCorrect: {
    borderColor: C.success,
    borderWidth: 4,
    borderBottomWidth: 6,
    backgroundColor: C.successBg,
  },
  optionWrong: {
    borderColor: C.danger,
    borderWidth: 4,
    borderBottomWidth: 6,
    backgroundColor: C.dangerBg,
  },
  optionDimmed: {
    opacity: 0.55,
  },
  mark: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: R.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markCorrect: { backgroundColor: C.success },
  markWrong: { backgroundColor: C.danger },
  markText: { color: C.primaryText, fontSize: 16, fontWeight: '800' },
  num: { color: C.text, fontWeight: '800' },
  word: { color: C.text, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  feedbackWrap: { alignItems: 'center', gap: S.md, width: '100%' },
  feedbackBanner: {
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
    borderRadius: R.pill,
    borderWidth: 2,
  },
  feedbackCorrect: { backgroundColor: C.successBg, borderColor: C.success },
  feedbackWrong: { backgroundColor: C.dangerBg, borderColor: C.danger },
  feedback: { ...T.heading, textAlign: 'center' },
});
