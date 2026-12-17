import { StyleSheet, Text, View } from 'react-native';

import type { Question } from '@/core/types';

import { ChoiceContent, describeChoice, OPTION_LETTERS } from './QuestionCard';
import { Rows, StimulusView } from './StimulusView';
import { C, R, S, SHADOW, T } from './theme';

/**
 * Cevaplarım ekranında bir deneme sorusu (Plus 08 tarzı, dokunulmaz): soru metni, görsel (hafıza sorusunda ezberlenen
 * görsel de), harfli şıklar; doğru şık yeşil "✓ Doğru", çocuğun yanlış seçimi kırmızı "✕ Senin cevabın".
 */
export function ReviewQuestion({ question, choice, width }: { question: Question; choice: number | null; width: number }) {
  const s = question.stimulus;
  const perRow = question.options.length > 4 ? 3 : 2;
  const gap = perRow === 3 ? 10 : 14;
  const optSize = Math.max(64, Math.min(130, (width - gap * (perRow - 1)) / perRow));
  const numDigits = Math.max(1, ...question.options.map((o) => (o.type === 'number' ? String(o.value).length : 1)));
  const numScale = numDigits >= 4 ? 0.25 : numDigits === 3 ? 0.3 : numDigits === 2 ? 0.38 : 0.42;

  return (
    <View style={styles.wrap}>
      <Text style={styles.prompt}>{question.prompt}</Text>
      {s.type !== 'odd' ? (
        <View style={styles.stimulus}>
          <StimulusView stimulus={s} />
        </View>
      ) : null}
      <Rows
        items={question.options}
        perRow={perRow}
        gap={gap}
        render={(o, i) => {
          const isAnswer = i === question.answerIndex;
          const isWrongPick = choice === i && !isAnswer;
          const compact = optSize < 120;
          const tag = isAnswer ? '✓ Doğru' : isWrongPick ? (compact ? '✕ Senin' : '✕ Senin cevabın') : null;
          return (
            <View
              key={i}
              accessible
              accessibilityLabel={`${OPTION_LETTERS[i]} şıkkı: ${describeChoice(o)}${tag ? `, ${isAnswer ? 'doğru cevap' : 'senin cevabın'}` : ''}`}
              style={[
                styles.option,
                { width: optSize, height: optSize },
                isAnswer && styles.optionCorrect,
                isWrongPick && styles.optionWrong,
              ]}
            >
              <View style={styles.letterBadge}>
                <Text style={styles.letter}>{OPTION_LETTERS[i]}</Text>
              </View>
              <ChoiceContent choice={o} size={optSize * 0.85} width={optSize} height={optSize} numScale={numScale} />
              {tag ? (
                <View style={[styles.tag, isAnswer ? styles.tagCorrect : styles.tagWrong]}>
                  <Text style={styles.tagText} numberOfLines={1}>
                    {tag}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.md, alignItems: 'center' },
  prompt: { ...T.heading, fontSize: 18, lineHeight: 26, alignSelf: 'stretch' },
  stimulus: { alignItems: 'center', maxWidth: '100%' },
  option: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  optionCorrect: { borderColor: C.success, backgroundColor: C.successBg },
  optionWrong: { borderColor: C.danger, backgroundColor: C.dangerBg },
  letterBadge: {
    position: 'absolute',
    top: -10,
    left: -10,
    zIndex: 1,
    width: 26,
    height: 26,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: 13, lineHeight: 17, fontWeight: '800', color: C.muted },
  tag: {
    position: 'absolute',
    bottom: 6,
    paddingHorizontal: S.sm,
    paddingVertical: 2,
    borderRadius: R.pill,
    maxWidth: '92%',
  },
  tagCorrect: { backgroundColor: C.success },
  tagWrong: { backgroundColor: C.danger },
  tagText: { color: C.primaryText, fontSize: 13, fontWeight: '800' },
});
