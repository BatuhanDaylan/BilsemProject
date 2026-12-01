import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Choice, Question } from '@/core/types';

import { FigureView } from './FigureView';
import { GridView, StimulusView } from './StimulusView';
import { C, useLayout } from './theme';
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
        <Text style={styles.hint}>{Math.round(memorizeMs / 1000)} saniye sonra kaybolacak</Text>
      </View>
    );
  }

  const optSize = unit * (landscape ? 1.5 : 1.3);
  return (
    <View style={[styles.body, landscape && { flexDirection: 'row' }]}>
      <View style={[styles.center, landscape && { flex: 1.2 }]}>
        <Text style={styles.prompt}>{question.prompt}</Text>
        {s.type !== 'memory' && <StimulusView stimulus={s} />}
      </View>

      <View style={[styles.center, landscape && { flex: 1 }]}>
        <View style={[styles.options, { width: optSize * 2 + 16 }]}>
          {question.options.map((o, i) => {
            const reveal = selected !== null;
            const isAnswer = i === question.answerIndex;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Seçenek ${i + 1}`}
                onPress={() => choose(i)}
                style={({ pressed }) => [
                  styles.option,
                  { width: optSize, height: optSize },
                  pressed && !reveal && { borderColor: C.primary },
                  reveal && isAnswer && { borderColor: C.success, backgroundColor: C.successBg },
                  reveal && i === selected && !isAnswer && { borderColor: C.danger, backgroundColor: C.dangerBg },
                ]}
              >
                <ChoiceContent choice={o} size={optSize} />
              </Pressable>
            );
          })}
        </View>

        {selected !== null && (
          <View style={styles.center}>
            <Text style={[styles.feedback, { color: correct ? C.success : C.danger }]}>
              {correct ? 'Harika, doğru!' : 'Olmadı, doğrusu yeşil olan.'}
            </Text>
            <Button title="Devam" onPress={() => onDone(correct)} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 24 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 20 },
  prompt: { fontSize: 22, fontWeight: '700', color: '#2B2A33', textAlign: 'center' },
  hint: { fontSize: 16, color: '#6B6977' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  option: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: { color: C.text, fontWeight: '700' },
  word: { color: C.text, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  feedback: { fontSize: 22, fontWeight: '700' },
});
