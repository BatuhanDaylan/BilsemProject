import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MEMORIZE_PROMPT, questionSpeechText } from '@/core/speech';
import type { Choice, Question } from '@/core/types';

import {
  CompoundShapeView,
  describeCompoundShape,
  describeDotCluster,
  describeFigure,
  describeOverlapFigure,
  describePartStrip,
  describeSliceCircle,
  DotClusterView,
  FigureView,
  OverlapFigureView,
  PartStripView,
  SliceCircleView,
} from './FigureView';
import { describeOddItem, OddItemView } from './stimuli/Odd';
import { describeShadowFigure, ShadowFigureView } from './stimuli/Shadow';
import { SpeakButton } from './SpeakButton';
import { AssembleGridView, describeAssembleGrid } from './stimuli/AssembleView';
import { describeEmoji, EmojiOptionView } from './stimuli/RelationView';
import { BalancePanView, describeBalancePan } from './stimuli/BalanceView';
import { FoldPaperView, describeFoldPaper } from './stimuli/FoldView';
import { ClosureFigureView, describeClosureFigure } from './stimuli/ClosureView';
import { GridView, Rows, StimulusView } from './StimulusView';
import { CompletePieceView, describeCompletePiece } from './stimuli/CompleteView';
import { describePuzzlePiece, PuzzlePieceView } from './stimuli/PuzzleView';
import { describeSubgridPatch, SubgridPatchView } from './stimuli/SubgridView';
import { describeSpanGrid, ScaledShapeView, SpanGridView } from './stimuli/NewTypesView';
import { CubeFaceView, describeCubeFace } from './stimuli/CubeNetView';
import { describePathCell, PathGridView } from './stimuli/PathView';
import { C, R, S, SHADOW, T, useLayout } from './theme';
import { Button } from './ui';

function describeChoice(choice: Choice): string {
  if (choice.type === 'figure') return describeFigure(choice.figure);
  if (choice.type === 'figures') return choice.figures.map((f) => describeFigure(f)).join(', ');
  if (choice.type === 'number') return String(choice.value);
  if (choice.type === 'text') return choice.value;
  if (choice.type === 'dotCluster') return describeDotCluster(choice.cluster);
  if (choice.type === 'partStrip') return describePartStrip(choice.strip);
  if (choice.type === 'compoundShape') return describeCompoundShape(choice.shape);
  if (choice.type === 'subgridPatch') return describeSubgridPatch(choice.cells);
  if (choice.type === 'completePiece') return describeCompletePiece(choice.piece);
  if (choice.type === 'oddItem') return describeOddItem(choice.item);
  if (choice.type === 'shadowFigure') return describeShadowFigure(choice.figure);
  if (choice.type === 'assembleGrid') return describeAssembleGrid(choice.grid);
  if (choice.type === 'overlapFigure') return describeOverlapFigure(choice.figure);
  if (choice.type === 'sliceCircle') return describeSliceCircle(choice.circle);
  if (choice.type === 'emoji') return describeEmoji(choice.item);
  if (choice.type === 'balancePan') return describeBalancePan(choice.items);
  if (choice.type === 'foldPaper') return describeFoldPaper(choice.paper);
  if (choice.type === 'closureFigure') return describeClosureFigure(choice.figure);
  if (choice.type === 'puzzlePiece') return describePuzzlePiece(choice.piece);
  if (choice.type === 'spanGrid') return describeSpanGrid(choice.size, choice.order);
  if (choice.type === 'scaledShape') return `${choice.cells.length} kareden şekil`;
  if (choice.type === 'cubeFace') return describeCubeFace(choice.face);
  if (choice.type === 'pathCell') return describePathCell(choice.size, choice.cell);
  return `${choice.grid.size}x${choice.grid.size} ızgara, ${choice.grid.lit.length} boyalı kutu`;
}

export function ChoiceContent({
  choice,
  size,
  width,
  height,
  numScale,
}: {
  choice: Choice;
  size: number;
  width: number;
  height: number;
  numScale: number;
}) {
  if (choice.type === 'figure') return <FigureView figure={choice.figure} size={size * 0.76} />;
  if (choice.type === 'figures') {
    const n = choice.figures.length;
    const gap = n >= 4 ? 3 : 5;
    const figSize = Math.max(18, Math.min(height * 0.56, (width - 18 - gap * (n - 1)) / n));
    return (
      <View style={[styles.choiceFiguresRow, { gap }]}>
        {choice.figures.map((f, idx) => (
          <FigureView key={idx} figure={f} size={figSize} />
        ))}
      </View>
    );
  }
  if (choice.type === 'number')
    return (
      <Text
        style={[styles.num, { fontSize: size * numScale }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
      >
        {choice.value}
      </Text>
    );
  if (choice.type === 'text')
    return (
      <Text style={[styles.word, { fontSize: Math.min(size * 0.2, 26) }]} numberOfLines={2} adjustsFontSizeToFit>
        {choice.value}
      </Text>
    );
  if (choice.type === 'dotCluster') return <DotClusterView cluster={choice.cluster} size={size * 0.82} />;
  if (choice.type === 'partStrip') return <PartStripView strip={choice.strip} size={size * 0.84} />;
  if (choice.type === 'compoundShape') return <CompoundShapeView shape={choice.shape} size={size * 0.82} />;
  if (choice.type === 'subgridPatch') return <SubgridPatchView cells={choice.cells} size={size * 0.8} />;
  if (choice.type === 'completePiece') return <CompletePieceView piece={choice.piece} size={size * 0.82} />;
  if (choice.type === 'oddItem') return <OddItemView item={choice.item} size={size * 0.84} />;
  if (choice.type === 'shadowFigure') return <ShadowFigureView figure={choice.figure} size={size * 0.84} />;
  if (choice.type === 'assembleGrid') return <AssembleGridView grid={choice.grid} size={size * 0.82} />;
  if (choice.type === 'overlapFigure') return <OverlapFigureView figure={choice.figure} size={size * 0.8} />;
  if (choice.type === 'sliceCircle') return <SliceCircleView circle={choice.circle} size={size * 0.82} />;
  if (choice.type === 'emoji') return <EmojiOptionView item={choice.item} size={size} />;
  if (choice.type === 'balancePan') return <BalancePanView items={choice.items} size={size * 0.84} />;
  if (choice.type === 'foldPaper') return <FoldPaperView paper={choice.paper} size={size * 0.84} />;
  if (choice.type === 'closureFigure') return <ClosureFigureView figure={choice.figure} size={size * 0.84} />;
  if (choice.type === 'puzzlePiece') return <PuzzlePieceView piece={choice.piece} size={size * 0.84} />;
  if (choice.type === 'spanGrid') return <SpanGridView size={choice.size} order={choice.order} px={size * 0.8} />;
  if (choice.type === 'scaledShape') return <ScaledShapeView cells={choice.cells} scale={choice.scale} px={size * 0.84} />;
  if (choice.type === 'cubeFace') return <CubeFaceView face={choice.face} size={size * 0.8} />;
  if (choice.type === 'pathCell')
    return (
      <PathGridView
        size={choice.size}
        cell={choice.cell}
        marker={choice.marker}
        color={choice.color}
        px={size * 0.82}
      />
    );
  return <GridView grid={choice.grid} size={size * 0.8} />;
}

/**
 * Tek soru. feedback=true (çalışma): seçince doğru/yanlış gösterir, "Devam" bekler.
 * feedback=false (deneme): seçince hemen onDone. Üst bileşen key={question.id} vermeli.
 */
export function QuestionCard({
  question,
  feedback,
  soundOn,
  onSoundToggle,
  onDone,
}: {
  question: Question;
  feedback: boolean;
  /** Ses açık mı (açıksa soru otomatik okunur); ayar üst ekranda tutulur. */
  soundOn: boolean;
  onSoundToggle: (on: boolean) => void;
  onDone: (correct: boolean) => void;
}) {
  const { width, landscape, unit } = useLayout();
  const speechText = questionSpeechText(question);
  const s = question.stimulus;
  const memorizeMs = 'memorizeMs' in s ? s.memorizeMs : 0;
  const [memorizing, setMemorizing] = useState(memorizeMs > 0);
  const [remainingMs, setRemainingMs] = useState(memorizeMs);
  const [selected, setSelected] = useState<number | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!memorizeMs) return;
    const t = setTimeout(() => setMemorizing(false), memorizeMs);
    return () => clearTimeout(t);
  }, [memorizeMs]);

  useEffect(() => {
    if (!memorizeMs || !memorizing) return;
    const started = Date.now();
    const id = setInterval(() => {
      setRemainingMs(Math.max(0, memorizeMs - (Date.now() - started)));
    }, 100);
    return () => clearInterval(id);
  }, [memorizeMs, memorizing]);

  const correct = selected === question.answerIndex;
  const choose = (i: number) => {
    if (selected !== null) return;
    if (!feedback) return onDone(i === question.answerIndex);
    setSelected(i);
  };

  if (memorizing) {
    const secsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
    const progressPct = Math.max(0, Math.min(100, (remainingMs / memorizeMs) * 100));
    const hurry = remainingMs <= 1200;
    return (
      <ScrollView contentContainerStyle={styles.memorizeBody}>
        <View style={styles.promptRow}>
          <Text style={styles.prompt}>{MEMORIZE_PROMPT}</Text>
          <SpeakButton text={MEMORIZE_PROMPT} speechKey={`${question.id}:memorize`} soundOn={soundOn} onToggle={onSoundToggle} />
        </View>
        <StimulusView stimulus={s} />
        <View style={styles.memoryTimerWrap}>
          <View
            style={[styles.hintPill, hurry && styles.hintPillWarn]}
            accessibilityLiveRegion="polite"
          >
            <Text style={[styles.hint, hurry && styles.hintWarn]}>{secsLeft} saniye kaldı</Text>
          </View>
          <View style={[styles.memoryTrack, hurry && styles.memoryTrackWarn]}>
            <View style={[styles.memoryFill, { width: `${progressPct}%` }, hurry && styles.memoryFillWarn]} />
          </View>
        </View>
      </ScrollView>
    );
  }

  const hasStimulus = !('memorizeMs' in s) && s.type !== 'odd';
  const twoCol = landscape && hasStimulus;
  const perRow = question.options.length > 4 ? 3 : 2;
  const optGap = perRow === 3 ? 12 : 16;
  const optColW = twoCol ? (width - S.md * 2 - S.lg) / 2.2 : width - S.md * 2;
  const maxOptSize = (optColW - optGap * (perRow - 1)) / perRow;
  const optSize = Math.max(64, Math.min(unit * (landscape ? 1.5 : 1.3), maxOptSize));
  const hasFigureSeqOptions = question.options.some((o) => o.type === 'figures');
  const optW = hasFigureSeqOptions
    ? Math.min(maxOptSize, Math.max(optSize, unit * (landscape ? 1.9 : 1.8)))
    : optSize;
  const optH = hasFigureSeqOptions ? Math.max(68, Math.round(optSize * 0.72)) : optSize;
  const markSize = Math.max(22, Math.min(28, Math.round(Math.min(optW, optH) * 0.22)));
  const maxChoiceDigits = Math.max(
    1,
    ...question.options.map((o) => (o.type === 'number' ? String(o.value).length : 1)),
  );
  const numScale = maxChoiceDigits >= 4 ? 0.25 : maxChoiceDigits === 3 ? 0.3 : maxChoiceDigits === 2 ? 0.38 : 0.42;

  return (
    // Kaydırılabilir: büyük seçeneklerle kısa ekranlarda "Devam" ekranın altında kesilmesin.
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.body, twoCol && { flexDirection: 'row', alignItems: 'center' }]}
    >
      <View style={[styles.center, twoCol && { flex: 1.2 }]}>
        <View style={styles.promptRow}>
          <Text style={styles.prompt}>{question.prompt}</Text>
          <SpeakButton text={speechText} speechKey={`${question.id}:ask`} soundOn={soundOn} onToggle={onSoundToggle} />
        </View>
        {hasStimulus ? <StimulusView stimulus={s} /> : null}
      </View>

      <View style={[styles.center, twoCol && { flex: 1 }]}>
        <Rows
          items={question.options}
          perRow={perRow}
          gap={optGap}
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
                accessibilityLabel={`Seçenek ${i + 1}: ${describeChoice(o)}`}
                accessibilityState={{ selected: i === selected, disabled: reveal }}
                onPress={() => choose(i)}
                style={({ pressed }) => [
                  styles.option,
                  { width: optW, height: optH },
                  pressed && !reveal && styles.optionPressed,
                  isRightReveal && styles.optionCorrect,
                  isWrongPick && styles.optionWrong,
                  isDimmed && styles.optionDimmed,
                ]}
              >
                <ChoiceContent choice={o} size={optSize} width={optW} height={optH} numScale={numScale} />
                {isRightReveal ? (
                  <View
                    style={[
                      styles.mark,
                      styles.markCorrect,
                      { width: markSize, height: markSize },
                    ]}
                  >
                    <Text style={[styles.markText, { fontSize: Math.round(markSize * 0.56) }]}>✓</Text>
                  </View>
                ) : null}
                {isWrongPick ? (
                  <View
                    style={[
                      styles.mark,
                      styles.markWrong,
                      { width: markSize, height: markSize },
                    ]}
                  >
                    <Text style={[styles.markText, { fontSize: Math.round(markSize * 0.56) }]}>✕</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          }}
        />

        {selected !== null && (
          <View
            style={styles.feedbackWrap}
            onLayout={() => scrollRef.current?.scrollToEnd({ animated: true })}
          >
            <View
              accessibilityLiveRegion="polite"
              style={[styles.feedbackBanner, correct ? styles.feedbackCorrect : styles.feedbackWrong]}
            >
              <Text style={[styles.feedback, { color: correct ? C.success : C.danger }]}>
                {correct ? 'Harika, doğru bildin!' : 'Neredeyse! Doğrusu ✓ işaretli olan.'}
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
  memorizeBody: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: S.lg, paddingVertical: S.md },
  center: { alignItems: 'center', justifyContent: 'center', gap: 20 },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.sm,
    maxWidth: '100%',
    paddingHorizontal: S.sm,
  },
  prompt: { ...T.heading, fontSize: 22, lineHeight: 30, textAlign: 'center', flexShrink: 1 },
  memoryTimerWrap: { alignItems: 'center', gap: S.xs },
  hintPill: {
    backgroundColor: C.accentSoft,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.pill,
  },
  hintPillWarn: {
    backgroundColor: C.warmSoft,
  },
  hint: { ...T.label, color: C.accent, fontVariant: ['tabular-nums'] },
  hintWarn: { color: C.warmText },
  memoryTrack: {
    width: 220,
    height: 12,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  memoryTrackWarn: {
    backgroundColor: C.warmSoft,
    borderColor: C.warm,
  },
  memoryFill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.accent,
  },
  memoryFillWarn: {
    backgroundColor: C.warm,
  },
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
    opacity: 0.45,
  },
  mark: {
    // Kartın köşesinin dışında: içerideki ızgara/şekli örtmesin.
    position: 'absolute',
    top: -10,
    right: -10,
    zIndex: 1,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markCorrect: { backgroundColor: C.success },
  markWrong: { backgroundColor: C.danger },
  markText: { color: C.primaryText, fontWeight: '800' },
  choiceFiguresRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  num: { color: C.text, fontWeight: '800', fontVariant: ['tabular-nums'], paddingHorizontal: 6 },
  word: { color: C.text, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  feedbackWrap: { alignItems: 'center', gap: S.md, width: '100%' },
  feedbackBanner: {
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
    borderRadius: R.lg,
    borderWidth: 2,
  },
  feedbackCorrect: { backgroundColor: C.successBg, borderColor: C.success },
  feedbackWrong: { backgroundColor: C.dangerBg, borderColor: C.danger },
  feedback: { fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
});
