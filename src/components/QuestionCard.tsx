import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { initialAttempt, isFinished, pickOption } from '@/core/attempts';
import { MEMORIZE_PROMPT, questionSpeechParts } from '@/core/speech';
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
import { describeOrnament, describeSpanGrid, OrnamentView, ScaledShapeView, SpanGridView } from './stimuli/NewTypesView';
import { describeTiles, TabPieceView, PieceSetView, SilhouetteView, TilesView } from './stimuli/PiecesView';
import { BoardPlanView, describeBoard } from './stimuli/BoardView';
import { ColorCubeView, CubeFaceView, describeColorCube, describeCubeFace } from './stimuli/CubeNetView';
import { CubesSvg, HeightPlanView, describeCubes } from './stimuli/CubesView';
import { describePathCell, PathGridView } from './stimuli/PathView';
import { describeEmojiSequence, EmojiSequenceOptionView } from './stimuli/MemoryView';
import {
  ColorGridView,
  describeColorGrid,
  describeRotatedLetter,
  describeTransformedEmoji,
  describeTray,
  RotatedLetterView,
  RotationTrayView,
  TransformedEmojiView,
} from './stimuli/RotationView';
import { ReadyImageView } from './stimuli/ReadyImageView';
import {
  describeJigsawPiece,
  describePictureCrop,
  describeShadowGroup,
  describeVectorPicture,
  JigsawPieceChoiceView,
  PictureCropChoiceView,
  VectorPictureView,
  VectorShadowGroupChoiceView,
} from './stimuli/VectorPictureView';
import { C, R, S, SHADOW, T, useLayout } from './theme';
import { Button } from './ui';

export function describeChoice(choice: Choice): string {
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
  if (choice.type === 'tiles') return describeTiles(choice.tiles);
  if (choice.type === 'tabPiece') return 'Yapboz parçası';
  if (choice.type === 'pieceSet') return `${choice.pieces.length} parça`;
  if (choice.type === 'silhouette') return 'Gölge';
  if (choice.type === 'boardPlan') return `Plan: ${describeBoard(choice)}`;
  if (choice.type === 'colorCube') return describeColorCube(choice.cube);
  if (choice.type === 'cubeBlock') return `${choice.cubes.length} küplü yapı`;
  if (choice.type === 'cubes') return describeCubes(choice.heights);
  if (choice.type === 'heightPlan') return `Plan: ${choice.heights.map((row) => row.join(' ')).join(', ')}`;
  if (choice.type === 'pathCell') return describePathCell(choice.size, choice.cell);
  if (choice.type === 'emojiSequence') return describeEmojiSequence(choice.items);
  if (choice.type === 'rotatedLetter')
    return describeRotatedLetter(choice.letter, choice.rotation, choice.mirrored);
  if (choice.type === 'ornament') return describeOrnament(choice.items);
  if (choice.type === 'tray') return describeTray(choice.items);
  if (choice.type === 'transformedEmoji')
    return describeTransformedEmoji(choice.item, choice.rotation, choice.flipX, choice.flipY);
  if (choice.type === 'vectorPicture') return describeVectorPicture(choice.picture);
  if (choice.type === 'pictureCrop') return describePictureCrop(choice.picture);
  if (choice.type === 'jigsawPiece') return describeJigsawPiece(choice.picture);
  if (choice.type === 'vectorShadowGroup') return describeShadowGroup(choice.pictures);
  if (choice.type === 'colorGrid') return describeColorGrid(choice.grid, choice.color);
  if (choice.type === 'image') return 'Resimli seçenek';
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
  if (choice.type === 'image') return <ReadyImageView image={choice.image} maxW={width * 0.92} maxH={height * 0.92} />;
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
  if (choice.type === 'tiles') return <TilesView tiles={choice.tiles} size={size * 0.84} />;
  if (choice.type === 'tabPiece') return <TabPieceView edges={choice.edges} color={choice.color} size={size * 0.92} />;
  if (choice.type === 'pieceSet') return <PieceSetView pieces={choice.pieces} size={size * 0.9} />;
  if (choice.type === 'silhouette') return <SilhouetteView shapes={choice.shapes} size={size * 0.88} />;
  if (choice.type === 'boardPlan') return <BoardPlanView {...choice} size={size * 0.88} />;
  if (choice.type === 'colorCube') return <ColorCubeView cube={choice.cube} size={size * 0.85} />;
  if (choice.type === 'cubeBlock') return <CubesSvg cubes={choice.cubes} maxW={size * 0.88} maxH={size * 0.88} />;
  if (choice.type === 'cubes') return <CubesSvg heights={choice.heights} maxW={size * 0.88} maxH={size * 0.88} />;
  if (choice.type === 'heightPlan') return <HeightPlanView heights={choice.heights} size={size * 0.75} />;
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
  if (choice.type === 'emojiSequence')
    return <EmojiSequenceOptionView items={choice.items} width={width} height={height} />;
  if (choice.type === 'rotatedLetter')
    return (
      <RotatedLetterView
        letter={choice.letter}
        rotation={choice.rotation}
        mirrored={choice.mirrored}
        color={choice.color}
        size={size * 0.84}
      />
    );
  if (choice.type === 'ornament') return <OrnamentView items={choice.items} size={size * 0.88} />;
  if (choice.type === 'tray') return <RotationTrayView items={choice.items} size={size * 0.86} />;
  if (choice.type === 'transformedEmoji')
    return (
      <TransformedEmojiView
        item={choice.item}
        rotation={choice.rotation}
        flipX={choice.flipX}
        flipY={choice.flipY}
        size={size * 0.84}
      />
    );
  if (choice.type === 'vectorPicture')
    return <VectorPictureView picture={choice.picture} size={size * 0.84} />;
  if (choice.type === 'pictureCrop')
    return <PictureCropChoiceView picture={choice.picture} crop={choice.crop} size={size * 0.8} />;
  if (choice.type === 'jigsawPiece')
    return (
      <JigsawPieceChoiceView
        picture={choice.picture}
        cell={choice.cell}
        edges={choice.edges}
        size={size * 0.88}
      />
    );
  if (choice.type === 'vectorShadowGroup')
    return <VectorShadowGroupChoiceView pictures={choice.pictures} width={width} height={height} />;
  if (choice.type === 'colorGrid')
    return <ColorGridView grid={choice.grid} color={choice.color} size={size * 0.82} />;
  return <GridView grid={choice.grid} size={size * 0.8} />;
}

/** Seçenek harfleri (deneme ve Cevaplarım ekranı). */
export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

/** Doğru bulununca (iki şans modu) sonraki soruya kendiliğinden geçmeden önceki bekleme. */
const AUTO_ADVANCE_MS = 900;

/**
 * Tek soru. Üst bileşen key={question.id} vermeli. onDone soru başına bir kez çağrılır.
 * - mode='none' (deneme): seçince hemen onDone.
 * - mode='reveal' (konu testi): seçince doğru/yanlış gösterir, "Devam" bekler.
 * - mode='retry' (serbest çalışma, macera tarzı): iki şans; doğruda kendiliğinden geçer, iki yanlışta doğruyu gösterip
 *   "Devam" bekler. onDone'a İLK denemenin sonucu gider.
 * - mode='pick' (deneme, Plus tarzı): dokunma şıkkı seçer (değiştirilebilir), "İlerle" onaylar; doğru/yanlış gösterilmez.
 *   Seçim onPick ile üst ekrana da bildirilir (süre dolunca seçili şık sayılsın diye).
 */
export function QuestionCard({
  question,
  mode,
  soundOn,
  onSoundToggle,
  onDone,
  onPick,
  optionScale = 1,
}: {
  question: Question;
  mode: 'none' | 'reveal' | 'retry' | 'pick';
  /** Seçenek kartı üst sınırı çarpanı (konu testi sade başlıkla biraz büyük kart kullanır). */
  optionScale?: number;
  /** Ses açık mı (açıksa soru otomatik okunur); ayar üst ekranda tutulur. */
  soundOn: boolean;
  onSoundToggle: (on: boolean) => void;
  onDone: (correct: boolean, choice?: number | null) => void;
  onPick?: (choice: number) => void;
}) {
  const { width, height, landscape, unit } = useLayout();
  const speechParts = questionSpeechParts(question);
  const s = question.stimulus;
  const memorizeMs = 'memorizeMs' in s ? (s.memorizeMs ?? 0) : 0;
  // Hazır sorularda ezber yönergesi ve görseli paketten gelir.
  const memorizePrompt =
    s.type === 'image' && s.study
      ? s.study.prompt
      : s.type === 'memoryItems' || s.type === 'memorySequence'
        ? 'Resimleri aklında tut!'
        : s.type === 'memoryPairs'
          ? 'Eşleri aklında tut!'
          : MEMORIZE_PROMPT;
  const [memorizing, setMemorizing] = useState(memorizeMs > 0);
  const [remainingMs, setRemainingMs] = useState(memorizeMs);
  const [selected, setSelected] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(initialAttempt);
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

  const retry = mode === 'retry';
  const pick = mode === 'pick';
  const correct = selected === question.answerIndex;
  const doneRef = useRef(false);
  const confirmPick = () => {
    if (selected === null || doneRef.current) return;
    doneRef.current = true;
    onDone(correct, selected);
  };
  const choose = (i: number) => {
    if (retry) return setAttempt((a) => pickOption(a, i, question.answerIndex));
    if (pick) {
      if (doneRef.current) return;
      setSelected(i);
      onPick?.(i);
      return;
    }
    if (selected !== null) return;
    if (mode === 'none') return onDone(i === question.answerIndex);
    setSelected(i);
  };

  // İki şans modunda doğru bulununca kısa kutlamadan sonra kendiliğinden geç (bileşen kalkarsa zamanlayıcı iptal).
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });
  useEffect(() => {
    if (!retry || !attempt.solved) return;
    const t = setTimeout(() => onDoneRef.current(attempt.firstTryCorrect === true), AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [retry, attempt.solved, attempt.firstTryCorrect]);

  const finished = pick ? false : retry ? isFinished(attempt) : selected !== null;
  const wrongPicks = retry
    ? attempt.wrong
    : !pick && selected !== null && selected !== question.answerIndex
      ? [selected]
      : [];

  if (memorizing) {
    const secsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
    const progressPct = Math.max(0, Math.min(100, (remainingMs / memorizeMs) * 100));
    const hurry = remainingMs <= 1200;
    return (
      <ScrollView contentContainerStyle={styles.memorizeBody}>
        <View style={styles.promptRow}>
          <Text style={styles.prompt}>{memorizePrompt}</Text>
          <SpeakButton parts={[memorizePrompt]} speechKey={`${question.id}:memorize`} soundOn={soundOn} onToggle={onSoundToggle} />
        </View>
        {s.type === 'image' && s.study ? (
          <ReadyImageView image={s.study.image} maxW={width - S.md * 2} maxH={height * 0.55} />
        ) : (
          <StimulusView stimulus={s} />
        )}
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

  // Kaybolan konum / eksik görsel / eşli görsel: ezber bitince cevap aşaması uyaranı gösterilir (öbür ezber sorularında gizlenir).
  const afterGrid = s.type === 'spanMarked' && s.after ? s.after : null;
  const hasAfterStimulus =
    afterGrid !== null || (s.type === 'memoryItems' && Boolean(s.after)) || s.type === 'memoryPairs';
  const hasStimulus =
    s.type === 'image' ? !!(s.image || s.note) : hasAfterStimulus || (!('memorizeMs' in s) && s.type !== 'odd');
  const twoCol = landscape && hasStimulus;
  const perRow = question.options.length > 4 ? 3 : 2;
  const optGap = perRow === 3 ? 12 : 16;
  const optColW = twoCol ? (width - S.md * 2 - S.lg) / 2.2 : width - S.md * 2;
  const maxOptSize = (optColW - optGap * (perRow - 1)) / perRow;
  const optSize = Math.max(64, Math.min(unit * (landscape ? 1.5 : 1.3) * optionScale, maxOptSize));
  const hasWideOptions = question.options.some(
    (o) => o.type === 'figures' || o.type === 'emojiSequence' || o.type === 'vectorShadowGroup',
  );
  const optW = hasWideOptions
    ? Math.min(maxOptSize, Math.max(optSize, unit * (landscape ? 1.9 : 1.8)))
    : optSize;
  const optH = hasWideOptions ? Math.max(68, Math.round(optSize * 0.72)) : optSize;
  const markSize = Math.max(22, Math.min(28, Math.round(Math.min(optW, optH) * 0.22)));
  const maxChoiceDigits = Math.max(
    1,
    ...question.options.map((o) => (o.type === 'number' ? String(o.value).length : 1)),
  );
  const numScale = maxChoiceDigits >= 4 ? 0.25 : maxChoiceDigits === 3 ? 0.3 : maxChoiceDigits === 2 ? 0.38 : 0.42;

  const body = (
    // Kaydırılabilir: büyük seçeneklerle kısa ekranlarda "Devam" ekranın altında kesilmesin.
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.body, twoCol && { flexDirection: 'row', alignItems: 'center' }]}
    >
      <View style={[styles.center, twoCol && { flex: 1.2 }]}>
        <View style={styles.promptRow}>
          <Text style={styles.prompt}>{question.prompt}</Text>
          <SpeakButton parts={speechParts} speechKey={`${question.id}:ask`} soundOn={soundOn} onToggle={onSoundToggle} />
        </View>
        {hasStimulus ? (
          <StimulusView stimulus={afterGrid && s.type === 'spanMarked' ? { ...s, grid: afterGrid } : s} answerPhase />
        ) : null}
      </View>

      <View style={[styles.center, twoCol && { flex: 1 }]}>
        <Rows
          items={question.options}
          perRow={perRow}
          gap={optGap}
          render={(o, i) => {
            const isAnswer = i === question.answerIndex;
            const isWrongPick = wrongPicks.includes(i);
            const isRightReveal = finished && isAnswer;
            const isDimmed = finished && !isAnswer && !isWrongPick;
            const disabled = finished || isWrongPick;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={pick ? `${OPTION_LETTERS[i]} şıkkı: ${describeChoice(o)}` : `Seçenek ${i + 1}: ${describeChoice(o)}`}
                accessibilityState={{ selected: retry ? isWrongPick || (attempt.solved && isAnswer) : i === selected, disabled }}
                disabled={disabled}
                onPress={() => choose(i)}
                style={({ pressed }) => [
                  styles.option,
                  { width: optW, height: optH },
                  pressed && !disabled && styles.optionPressed,
                  isRightReveal && styles.optionCorrect,
                  isWrongPick && styles.optionWrong,
                  isWrongPick && retry && styles.optionFaded,
                  isDimmed && styles.optionDimmed,
                  pick && i === selected && styles.optionSelected,
                ]}
              >
                {pick ? (
                  <View style={[styles.letterBadge, i === selected ? styles.letterBadgeOn : null]}>
                    <Text style={[styles.letter, i === selected ? styles.letterOn : null]}>{OPTION_LETTERS[i]}</Text>
                  </View>
                ) : null}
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

        {retry ? (
          <RetryFeedback
            attempt={attempt}
            onContinue={() => onDone(false)}
            onLayout={() => scrollRef.current?.scrollToEnd({ animated: true })}
          />
        ) : null}

        {!retry && !pick && selected !== null && (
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
  if (!pick) return body;
  // Deneme: "İlerle" ekranın altında sabit (telefonda kaydırmadan görünsün).
  return (
    <View style={styles.pickWrap}>
      {body}
      <View style={styles.pickFooter}>
        <Button title="İlerle" onPress={confirmPick} disabled={selected === null} />
      </View>
    </View>
  );
}

/** İki şans modunun alt bandı: "Tekrar dene!" / "Harika!" / "Buldun, aferin!" / doğru gösterildi + Devam. */
function RetryFeedback({
  attempt,
  onContinue,
  onLayout,
}: {
  attempt: typeof initialAttempt;
  onContinue: () => void;
  onLayout: () => void;
}) {
  if (!attempt.wrong.length && !attempt.solved) return null;
  const tone = attempt.solved ? 'success' : attempt.revealed ? 'danger' : 'warm';
  const text = attempt.solved
    ? attempt.firstTryCorrect
      ? 'Harika!'
      : 'Buldun, aferin!'
    : attempt.revealed
      ? 'Doğrusu ✓ işaretli olan.'
      : 'Tekrar dene!';
  return (
    <View style={styles.feedbackWrap} onLayout={onLayout}>
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.feedbackBanner,
          tone === 'success' ? styles.feedbackCorrect : tone === 'danger' ? styles.feedbackWrong : styles.feedbackRetry,
        ]}
      >
        <Text
          style={[
            styles.feedback,
            { color: tone === 'success' ? C.success : tone === 'danger' ? C.danger : C.warmText },
          ]}
        >
          {text}
        </Text>
      </View>
      {attempt.revealed ? <Button title="Devam" onPress={onContinue} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: S.lg, paddingBottom: S.lg, paddingTop: S.sm },
  pickWrap: { flex: 1 },
  pickFooter: { paddingTop: S.sm, width: '100%', maxWidth: 520, alignSelf: 'center' },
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
  optionFaded: {
    opacity: 0.55,
  },
  optionSelected: {
    borderColor: C.primary,
    borderWidth: 4,
    borderBottomWidth: 6,
    backgroundColor: C.primarySoft,
  },
  // Köşenin dışında (✓/✕ işaretinin karşı köşesi): ızgara/şekli örtmesin.
  letterBadge: {
    position: 'absolute',
    top: -10,
    left: -10,
    zIndex: 1,
    width: 28,
    height: 28,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeOn: { backgroundColor: C.primary, borderColor: C.primary },
  letter: { fontSize: 14, lineHeight: 18, fontWeight: '800', color: C.muted },
  letterOn: { color: C.primaryText },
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
  feedbackRetry: { backgroundColor: C.warmSoft, borderColor: C.warm },
  feedback: { fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
});
