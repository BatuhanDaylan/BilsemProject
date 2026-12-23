import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import type { DotCluster, Figure, Grid, OverlapFigure, SliceCircle, Stimulus } from '@/core/types';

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
import {
  CompleteStimulusView,
  JigsawSquareStimulusView,
  PatternedSquareStimulusView,
  TwoPiecesSquareStimulusView,
} from './stimuli/CompleteView';
import {
  SubgridCountSeqStimulusView,
  SubgridSameSeqStimulusView,
  SubgridStimulusView,
} from './stimuli/SubgridView';
import { ShadowSilhouetteView } from './stimuli/Shadow';
import { AssembleStimulusView } from './stimuli/AssembleView';
import { BalanceEquationStimulusView, BalanceStimulusView } from './stimuli/BalanceView';
import { CubesStimulusView, HeightPlanView } from './stimuli/CubesView';
import {
  EmojiAnalogyStimulusView,
  EmojiSequenceStimulusView,
  FigurePairsStimulusView,
  StoryStimulusView,
} from './stimuli/RelationView';
import { FoldCutStimulusView, FoldStimulusView, FoldTransparentStimulusView } from './stimuli/FoldView';
import {
  MirrorClockStimulusView,
  MirrorGridStimulusView,
  MirrorSymmetricStimulusView,
  MirrorTextStimulusView,
} from './stimuli/MirrorView';
import { NegativeCutoutStimulusView, NegativeHalfStimulusView } from './stimuli/NegativeView';
import { ClosureStimulusView } from './stimuli/ClosureView';
import { PuzzleStimulusView } from './stimuli/PuzzleView';
import {
  DifferenceStimulusView,
  DifferenceWhereStimulusView,
  OrnamentView,
  ScaledShapeView,
  SpanGridView,
  SpanMarkedView,
  SpanShapesView,
} from './stimuli/NewTypesView';
import {
  HiddenArrowWalkStimulusView,
  HiddenLetterFilterStimulusView,
  HiddenPaintStimulusView,
  HiddenPictureKeyStimulusView,
  HiddenStimulusView,
} from './stimuli/HiddenView';
import { CountObjectsStimulusView, CountStimulusView } from './stimuli/CountView';
import {
  MemoryItemsStimulusView,
  MemoryPairQueryView,
  MemoryPairsStimulusView,
  MemorySequenceStimulusView,
} from './stimuli/MemoryView';
import {
  GridAnalogyStimulusView,
  GridSequenceStimulusView,
  ObjectTransformStimulusView,
  RotationSlideStimulusView,
  RotationTrayView,
  RotationWheelStimulusView,
} from './stimuli/RotationView';
import { CipherMultiStepStimulusView, CipherSwapStimulusView } from './stimuli/CipherExtrasView';
import { JigsawBoardView, OutlineStimulusView, WallpaperView } from './stimuli/PiecesView';
import { BoardStimulusView } from './stimuli/BoardView';
import { ColorNetView, CubeNetStimulusView, CubeRollView } from './stimuli/CubeNetView';
import {
  PathGridView,
  PathRouteStimulusView,
  PathStimulusView,
  PathTurnsStimulusView,
} from './stimuli/PathView';
import {
  CipherTableStimulusView,
  NumberMachineStimulusView,
  NumberTableStimulusView,
  ShapeNumberStimulusView,
} from './stimuli/NumberExtrasView';
import { describeOddItem, OddItemView } from './stimuli/Odd';
import { ReadyStimulusView } from './stimuli/ReadyImageView';
import {
  MissingPartStimulusView,
  PictureJigsawStimulusView,
  PictureShapesStimulusView,
  PiecePlaceStimulusView,
  ScrambledPictureStimulusView,
  VectorShadowGroupStimulusView,
  VectorShadowStimulusView,
} from './stimuli/VectorPictureView';
import { C, R, S, SHADOW, T, useLayout } from './theme';

function Cell({ size, children }: { size: number; children?: ReactNode }) {
  const missing = children === undefined;
  return (
    <View
      accessible={missing}
      accessibilityLabel={missing ? 'Soru işareti' : undefined}
      style={[styles.cell, missing && styles.cellMissing, { width: size, height: size }]}
    >
      {children ?? <Text style={[styles.qmark, { fontSize: size * 0.46 }]}>?</Text>}
    </View>
  );
}

const figureCell = (f: Figure | null, i: number, size: number) => (
  <Cell key={i} size={size}>
    {f ? <FigureView figure={f} size={size * 0.82} /> : undefined}
  </Cell>
);

function AnalogyArrow({ width }: { width: number }) {
  const height = Math.round(width * 0.64);
  return (
    <Svg width={width} height={height} viewBox="0 0 44 28">
      <Line
        x1={4}
        y1={14}
        x2={36}
        y2={14}
        stroke={C.accent}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <Polyline
        points="26,5 38,14 26,23"
        fill="none"
        stroke={C.accent}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function describeAnalogy(a: Figure, b: Figure, c: Figure): string {
  const showDir = a.rotation !== 0 || b.rotation !== 0 || c.rotation !== 0;
  return `Birinci çift: ${describeFigure(a, 'abl', showDir)} ${describeFigure(b, 'dat', showDir)}. İkinci çift: ${describeFigure(c, 'abl', showDir)} soru işaretine.`;
}

function describeOverlapAnalogy(a: OverlapFigure, b: OverlapFigure, c: OverlapFigure): string {
  return `Birinci çift: ${describeOverlapFigure(a)} değişip ${describeOverlapFigure(b)} oluyor. İkinci çift: ${describeOverlapFigure(c)} soru işaretine.`;
}

function describeGridMatrix(cells: (Grid | null)[]): string {
  const rows = [0, 1, 2].map((r) => {
    const items = cells
      .slice(r * 3, r * 3 + 3)
      .map((g) => (g ? `${g.lit.length} boyalı kutu` : 'soru işareti'))
      .join(', ');
    return `${r + 1}. satır: ${items}`;
  });
  return `3x3 ızgara birleşim matrisi. ${rows.join('. ')}.`;
}

/**
 * Satır satır çizilir (flexWrap değil): hücre = boyut/n ondalık çıkınca yuvarlama son hücreyi alt satıra
 * kaydırıyordu (telefonda 3×3 ızgara 2 sütuna dönüp seçeneklerin üstüne biniyordu).
 */
export function Rows<T>({ items, perRow, gap, render }: { items: T[]; perRow: number; gap: number; render: (item: T, i: number) => ReactNode }) {
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) => items.slice(r * perRow, r * perRow + perRow));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap, justifyContent: 'center' }}>
          {row.map((item, c) => render(item, r * perRow + c))}
        </View>
      ))}
    </View>
  );
}

export function GridView({ grid, size }: { grid: Grid; size: number }) {
  const framed = size >= 130;
  const frameInset = framed ? 16 : 0;
  const cell = (size - frameInset) / grid.size;
  const pad = Math.max(1, Math.min(3, Math.round(cell * 0.06)));
  const radius = Math.max(3, Math.min(R.sm - 2, Math.round(cell * 0.16)));
  const borderW = cell < 24 ? 1.5 : 2;
  const litSet = new Set(grid.lit);

  return (
    <View
      accessible
      accessibilityLabel={`${grid.size}x${grid.size} ızgara, ${grid.lit.length} boyalı kutu`}
      style={[{ width: size, height: size }, framed && styles.gridFrame]}
    >
      <Rows
        items={Array.from({ length: grid.size * grid.size }, (_, i) => i)}
        perRow={grid.size}
        gap={0}
        render={(i) => (
          <View key={i} style={{ width: cell, height: cell, padding: pad }}>
            <View
              style={[
                styles.gridCell,
                { borderRadius: radius, borderWidth: borderW },
                litSet.has(i) && styles.gridCellLit,
              ]}
            />
          </View>
        )}
      />
    </View>
  );
}

export function StimulusView({ stimulus, answerPhase = false }: { stimulus: Stimulus; answerPhase?: boolean }) {
  const { stimW, unit, landscape, height } = useLayout();

  if (stimulus.type === 'sequence') {
    const n = stimulus.items.length;
    const size = Math.min(unit, (stimW - 8 * n) / n);
    return <View style={styles.row}>{stimulus.items.map((f, i) => figureCell(f, i, size))}</View>;
  }
  if (stimulus.type === 'partSequence') {
    const n = stimulus.items.length;
    const size = Math.min(unit, (stimW - 8 * n) / n);
    return (
      <View style={styles.row}>
        {stimulus.items.map((strip, i) => (
          <Cell key={i} size={size}>
            {strip ? (
              <View accessible accessibilityLabel={describePartStrip(strip)}>
                <PartStripView strip={strip} size={size * 0.86} />
              </View>
            ) : undefined}
          </Cell>
        ))}
      </View>
    );
  }
  if (stimulus.type === 'matrix') {
    const size = Math.min(unit, (stimW - 16) / 3, (landscape ? height - 220 : height * 0.4) / 3);
    return <Rows items={stimulus.cells} perRow={3} gap={8} render={(f, i) => figureCell(f, i, size)} />;
  }
  if (stimulus.type === 'dotMatrix') {
    const size = Math.min(unit * 1.15, (stimW - 16) / 3, (landscape ? height - 220 : height * 0.42) / 3);
    const label = `3x3 nokta matrisi. ${stimulus.cells
      .map((c: DotCluster | null) => (c ? describeDotCluster(c) : 'soru işareti'))
      .join(', ')}.`;
    return (
      <View accessible accessibilityLabel={label}>
        <Rows
          items={stimulus.cells}
          perRow={3}
          gap={8}
          render={(c, i) => (
            <Cell key={i} size={size}>
              {c ? <DotClusterView cluster={c} size={size * 0.84} /> : undefined}
            </Cell>
          )}
        />
      </View>
    );
  }
  if (stimulus.type === 'gridMatrix') {
    const size = Math.min(unit * 1.15, (stimW - 16) / 3, (landscape ? height - 220 : height * 0.42) / 3);
    const subN = stimulus.cells.find((g) => g !== null)?.size ?? 3;
    const gridSize = Math.max(48, Math.floor((size * 0.82) / subN) * subN);
    return (
      <View accessible accessibilityLabel={describeGridMatrix(stimulus.cells)}>
        <Rows
          items={stimulus.cells}
          perRow={3}
          gap={8}
          render={(g, i) => (
            <Cell key={i} size={size}>
              {g ? <GridView grid={g} size={gridSize} /> : undefined}
            </Cell>
          )}
        />
      </View>
    );
  }
  if (stimulus.type === 'sliceMatrix') {
    const size = Math.min(unit * 1.15, (stimW - 16) / 3, (landscape ? height - 220 : height * 0.42) / 3);
    const label = `3x3 dilimli daire matrisi. ${stimulus.cells
      .map((c: SliceCircle | null) => (c ? describeSliceCircle(c) : 'soru işareti'))
      .join(', ')}.`;
    return (
      <View accessible accessibilityLabel={label}>
        <Rows
          items={stimulus.cells}
          perRow={3}
          gap={8}
          render={(c, i) => (
            <Cell key={i} size={size}>
              {c ? <SliceCircleView circle={c} size={size * 0.84} /> : undefined}
            </Cell>
          )}
        />
      </View>
    );
  }
  if (stimulus.type === 'overlapAnalogy') {
    const arrowW = 40;
    const colGap = 12;
    const rowGap = 14;
    const maxW = (stimW - arrowW - colGap * 2) / 2;
    const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
    const size = Math.max(56, Math.min(unit * 1.1, maxW, maxH));
    const ovCell = (f: OverlapFigure | null, i: number) => (
      <Cell key={i} size={size}>
        {f ? <OverlapFigureView figure={f} size={size * 0.82} /> : undefined}
      </Cell>
    );
    return (
      <View
        accessible
        accessibilityLabel={describeOverlapAnalogy(stimulus.a, stimulus.b, stimulus.c)}
        style={[styles.analogyWrap, { gap: rowGap }]}
      >
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {ovCell(stimulus.a, 0)}
          <AnalogyArrow width={arrowW} />
          {ovCell(stimulus.b, 1)}
        </View>
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {ovCell(stimulus.c, 2)}
          <AnalogyArrow width={arrowW} />
          {ovCell(null, 3)}
        </View>
      </View>
    );
  }
  if (stimulus.type === 'countAnalogy') {
    const arrowW = 40;
    const colGap = 12;
    const rowGap = 14;
    const maxW = (stimW - arrowW - colGap * 2) / 2;
    const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
    const size = Math.max(64, Math.min(unit * 1.15, maxW, maxH));
    const countCell = (figs: Figure[] | null, i: number) => {
      if (!figs) return <Cell key={i} size={size} />;
      const n = figs.length;
      const perRow = n <= 2 ? n : 2;
      const figPx = Math.round(size * (n === 1 ? 0.64 : n === 2 ? 0.38 : 0.34));
      return (
        <Cell key={i} size={size}>
          <Rows
            items={figs}
            perRow={perRow}
            gap={3}
            render={(f, k) => <FigureView key={k} figure={f} size={figPx} />}
          />
        </Cell>
      );
    };
    return (
      <View
        accessible
        accessibilityLabel={`Birinci çift: ${stimulus.a.length} ${describeFigure(stimulus.a[0])} değişip ${stimulus.b.length} ${describeFigure(stimulus.b[0])} oluyor. İkinci çift: ${stimulus.c.length} ${describeFigure(stimulus.c[0])} soru işaretine.`}
        style={[styles.analogyWrap, { gap: rowGap }]}
      >
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {countCell(stimulus.a, 0)}
          <AnalogyArrow width={arrowW} />
          {countCell(stimulus.b, 1)}
        </View>
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {countCell(stimulus.c, 2)}
          <AnalogyArrow width={arrowW} />
          {countCell(null, 3)}
        </View>
      </View>
    );
  }
  if (stimulus.type === 'fillAnalogy') {
    const arrowW = 40;
    const colGap = 12;
    const rowGap = 14;
    const maxW = (stimW - arrowW - colGap * 2) / 2;
    const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
    const size = Math.max(56, Math.min(unit * 1.1, maxW, maxH));
    const fillCell = (item: typeof stimulus.a | null, i: number) => (
      <Cell key={i} size={size}>
        {item ? <OddItemView item={item} size={size * 0.82} /> : undefined}
      </Cell>
    );
    return (
      <View
        accessible
        accessibilityLabel={`Birinci çift: ${describeOddItem(stimulus.a)} değişip ${describeOddItem(stimulus.b)} oluyor. İkinci çift: ${describeOddItem(stimulus.c)} soru işaretine.`}
        style={[styles.analogyWrap, { gap: rowGap }]}
      >
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {fillCell(stimulus.a, 0)}
          <AnalogyArrow width={arrowW} />
          {fillCell(stimulus.b, 1)}
        </View>
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {fillCell(stimulus.c, 2)}
          <AnalogyArrow width={arrowW} />
          {fillCell(null, 3)}
        </View>
      </View>
    );
  }
  if (stimulus.type === 'numberTable') return <NumberTableStimulusView cells={stimulus.cells} />;
  if (stimulus.type === 'numberMachine')
    return <NumberMachineStimulusView examples={stimulus.examples} queryInput={stimulus.queryInput} />;
  if (stimulus.type === 'shapeNumber')
    return <ShapeNumberStimulusView examples={stimulus.examples} query={stimulus.query} />;
  if (stimulus.type === 'cipherTable')
    return (
      <CipherTableStimulusView
        size={stimulus.size}
        cells={stimulus.cells}
        example={stimulus.example}
        query={stimulus.query}
      />
    );
  if (stimulus.type === 'figurePairs') return <FigurePairsStimulusView examples={stimulus.examples} />;
  if (stimulus.type === 'balanceEquation')
    return <BalanceEquationStimulusView equations={stimulus.equations} query={stimulus.query} />;
  if (stimulus.type === 'spanMarked')
    return <SpanMarkedView grid={stimulus.grid} px={Math.min(stimW, unit * 3.2)} />;
  if (stimulus.type === 'spanShapes')
    return <SpanShapesView size={stimulus.size} items={stimulus.items} px={Math.min(stimW, unit * 3.2)} />;
  if (stimulus.type === 'spanSingle')
    return (
      <View style={styles.gridFrame}>
        <PathGridView
          size={stimulus.size}
          cell={stimulus.cell}
          marker={stimulus.marker}
          color={stimulus.color}
          px={Math.min(stimW - 16, unit * 3.0)}
        />
      </View>
    );
  if (stimulus.type === 'pathRoute') return <PathRouteStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'pathTurns') return <PathTurnsStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'analogy') {
    const arrowW = 40;
    const colGap = 12;
    const rowGap = 14;
    const maxW = (stimW - arrowW - colGap * 2) / 2;
    const maxH = ((landscape ? height - 220 : height * 0.38) - rowGap) / 2;
    const size = Math.max(56, Math.min(unit * 1.1, maxW, maxH));
    return (
      <View
        accessible
        accessibilityLabel={describeAnalogy(stimulus.a, stimulus.b, stimulus.c)}
        style={[styles.analogyWrap, { gap: rowGap }]}
      >
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {figureCell(stimulus.a, 0, size)}
          <AnalogyArrow width={arrowW} />
          {figureCell(stimulus.b, 1, size)}
        </View>
        <View style={[styles.analogyRow, { gap: colGap }]}>
          {figureCell(stimulus.c, 2, size)}
          <AnalogyArrow width={arrowW} />
          {figureCell(null, 3, size)}
        </View>
      </View>
    );
  }
  if (stimulus.type === 'numbers') {
    const n = stimulus.items.length;
    const size = Math.min(unit, (stimW - 8 * n) / n);
    const maxDigits = Math.max(1, ...stimulus.items.map((x) => (x === null ? 1 : String(x).length)));
    const numScale = maxDigits >= 3 ? 0.3 : maxDigits === 2 ? 0.37 : 0.43;
    return (
      <View style={styles.row}>
        {stimulus.items.map((x, i) => (
          <Cell key={i} size={size}>
            {x === null ? undefined : (
              <Text
                style={[styles.num, { fontSize: size * numScale }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                {x}
              </Text>
            )}
          </Cell>
        ))}
      </View>
    );
  }
  if (stimulus.type === 'image') {
    // Ezber aşamasında QuestionCard ezber görselini ayrıca çizer; burada soru görseli + yönerge satırı.
    return (
      <ReadyStimulusView
        image={stimulus.image}
        note={stimulus.note}
        stimW={stimW}
        maxH={landscape ? height * 0.6 : height * 0.42}
      />
    );
  }
  if (stimulus.type === 'text') {
    return (
      <View style={[styles.textCard, { maxWidth: stimW }]}>
        <Text
          style={[
            styles.textBody,
            { fontSize: landscape ? 24 : 21, lineHeight: landscape ? 34 : 30 },
            // Maddeli ipucu listeleri ortalanınca okunmuyor: sola hizala.
            stimulus.text.includes('•') && { textAlign: 'left' },
          ]}
        >
          {stimulus.text}
        </Text>
      </View>
    );
  }
  if (stimulus.type === 'cipher') {
    const keyGap = 6;
    const keyPerRow = stimulus.key.length <= 4 ? stimulus.key.length : stimW >= 340 ? 5 : 3;
    const innerKeyW = stimW - 20;
    const keyCardW = Math.max(
      54,
      Math.min(landscape ? Math.min(82, unit * 0.92) : 76, Math.floor((innerKeyW - keyGap * (keyPerRow - 1)) / keyPerRow)),
    );
    const keyFigSize = Math.round(keyCardW * 0.54);
    const keyDigitSize = Math.max(16, Math.round(keyCardW * 0.28));
    const keyLabel = `Anahtar: ${stimulus.key
      .map((e) => `${describeFigure(e.figure, 'nom', false, stimulus.matchColor)} ${e.digit}`)
      .join(', ')}`;

    return (
      <View style={[styles.cipherWrap, { maxWidth: stimW }]}>
        <View accessible accessibilityLabel={keyLabel} style={[styles.cipherKeyBox, { maxWidth: stimW }]}>
          <Text style={styles.cipherSectionLabel}>Anahtar</Text>
          <Rows
            items={stimulus.key}
            perRow={keyPerRow}
            gap={keyGap}
            render={(entry, i) => (
              <View key={i} style={[styles.cipherKeyCard, { width: keyCardW }]}>
                <FigureView figure={entry.figure} size={keyFigSize} />
                <View style={styles.cipherKeyRow}>
                  <Text style={styles.cipherEq}>=</Text>
                  <Text style={[styles.cipherDigit, { fontSize: keyDigitSize }]}>{entry.digit}</Text>
                </View>
              </View>
            )}
          />
        </View>

        {stimulus.query.kind === 'figures' ? (
          (() => {
            const figs = stimulus.query.figures;
            const n = figs.length;
            const codeSize = Math.max(50, Math.min(unit * 0.92, (stimW - 8 * (n - 1) - 16) / n));
            const codeLabel = `Şifre: ${figs
              .map((f) => describeFigure(f, 'nom', false, stimulus.matchColor))
              .join(', ')}`;
            return (
              <View accessible accessibilityLabel={codeLabel} style={styles.cipherQueryBox}>
                <View style={styles.cipherBadge}>
                  <Text style={styles.cipherBadgeText}>Şifre</Text>
                </View>
                <View style={styles.row}>{figs.map((f, i) => figureCell(f, i, codeSize))}</View>
              </View>
            );
          })()
        ) : (
          <View
            accessible
            accessibilityLabel={`Sayı: ${stimulus.query.value}`}
            style={styles.cipherQueryBox}
          >
            <View style={styles.cipherBadge}>
              <Text style={styles.cipherBadgeText}>Sayı</Text>
            </View>
            <View style={styles.cipherNumberCard}>
              <Text
                style={[
                  styles.cipherNumberText,
                  { fontSize: Math.max(30, Math.min(44, unit * 0.5)) },
                ]}
              >
                {stimulus.query.value}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  }
  if (stimulus.type === 'subgrid') {
    const viewSize = Math.min(stimW, unit * 3.1, landscape ? height - 180 : height * 0.38);
    return <SubgridStimulusView size={stimulus.size} cells={stimulus.cells} viewSize={viewSize} />;
  }
  if (stimulus.type === 'subgridCountSeq') {
    return <SubgridCountSeqStimulusView target={stimulus.target} items={stimulus.items} perRow={stimulus.perRow} />;
  }
  if (stimulus.type === 'subgridSameSeq') {
    return <SubgridSameSeqStimulusView items={stimulus.items} />;
  }
  if (stimulus.type === 'complete') {
    const viewSize = Math.min(stimW, unit * 3.0, landscape ? height - 180 : height * 0.38);
    return (
      <CompleteStimulusView
        size={stimulus.size}
        filled={stimulus.filled}
        color={stimulus.color}
        viewSize={viewSize}
      />
    );
  }
  if (stimulus.type === 'jigsawSquare') {
    const viewSize = Math.min(stimW, unit * 2.9, landscape ? height - 180 : height * 0.36);
    return (
      <JigsawSquareStimulusView
        piece={stimulus.piece}
        side={stimulus.side}
        color={stimulus.color}
        viewSize={viewSize}
      />
    );
  }
  if (stimulus.type === 'patternedSquare') {
    const viewSize = Math.min(stimW, unit * 3.0, landscape ? height - 180 : height * 0.38);
    return (
      <PatternedSquareStimulusView
        size={stimulus.size}
        cells={stimulus.cells}
        missingTop={stimulus.missingTop}
        missingLeft={stimulus.missingLeft}
        viewSize={viewSize}
      />
    );
  }
  if (stimulus.type === 'twoPiecesSquare') {
    return <TwoPiecesSquareStimulusView piece={stimulus.piece} />;
  }
  if (stimulus.type === 'odd') return null;
  if (stimulus.type === 'shadow') {
    return (
      <ShadowSilhouetteView
        parts={stimulus.parts}
        mirrored={stimulus.mirrored}
        size={Math.min(stimW, unit * 2.8)}
      />
    );
  }
  if (stimulus.type === 'assemble') {
    return <AssembleStimulusView pieces={stimulus.pieces} allowRotation={stimulus.allowRotation} />;
  }
  if (stimulus.type === 'cubes')
    return <CubesStimulusView heights={stimulus.heights} colors={stimulus.colors} box={stimulus.box} />;
  if (stimulus.type === 'wallpaper') return <WallpaperView size={stimulus.size} cells={stimulus.cells} />;
  if (stimulus.type === 'jigsaw') return <JigsawBoardView {...stimulus} />;
  if (stimulus.type === 'outline') return <OutlineStimulusView shapes={stimulus.shapes} />;
  if (stimulus.type === 'board') return <BoardStimulusView {...stimulus} />;
  if (stimulus.type === 'cubeBlock') return <CubesStimulusView cubes={stimulus.cubes} />;
  if (stimulus.type === 'colorNet') return <ColorNetView cells={stimulus.cells} />;
  if (stimulus.type === 'cubeRoll') return <CubeRollView {...stimulus} />;
  if (stimulus.type === 'heightPlan') return <HeightPlanView heights={stimulus.heights} size={180} />;
  if (stimulus.type === 'story') {
    return <StoryStimulusView text={stimulus.text} scene={stimulus.scene} cast={stimulus.cast} things={stimulus.things} />;
  }
  if (stimulus.type === 'emojiAnalogy') {
    return <EmojiAnalogyStimulusView a={stimulus.a} b={stimulus.b} c={stimulus.c} />;
  }
  if (stimulus.type === 'emojiSequence') return <EmojiSequenceStimulusView items={stimulus.items} />;
  if (stimulus.type === 'balance')
    return <BalanceStimulusView scales={stimulus.scales} queryLeft={stimulus.queryLeft} />;
  if (stimulus.type === 'fold')
    return <FoldStimulusView size={stimulus.size} folds={stimulus.folds} punches={stimulus.punches} />;
  if (stimulus.type === 'foldCut')
    return <FoldCutStimulusView size={stimulus.size} folds={stimulus.folds} cuts={stimulus.cuts} />;
  if (stimulus.type === 'foldTransparent')
    return <FoldTransparentStimulusView size={stimulus.size} fold={stimulus.fold} lit={stimulus.lit} />;
  if (stimulus.type === 'mirrorGrid')
    return <MirrorGridStimulusView grid={stimulus.grid} axis={stimulus.axis} />;
  if (stimulus.type === 'mirrorClock')
    return <MirrorClockStimulusView hour={stimulus.hour} minute={stimulus.minute} />;
  if (stimulus.type === 'mirrorText') return <MirrorTextStimulusView text={stimulus.text} />;
  if (stimulus.type === 'mirrorSymmetric') return <MirrorSymmetricStimulusView axis={stimulus.axis} />;
  if (stimulus.type === 'negativeCutout')
    return <NegativeCutoutStimulusView size={stimulus.size} cutout={stimulus.cutout} color={stimulus.color} />;
  if (stimulus.type === 'negativeHalf')
    return <NegativeHalfStimulusView grid={stimulus.grid} half={stimulus.half} />;
  if (stimulus.type === 'closure') {
    const viewSize = Math.min(stimW, unit * 2.8, landscape ? height - 180 : height * 0.36);
    return <ClosureStimulusView figure={stimulus.figure} masks={stimulus.masks} size={viewSize} />;
  }
  if (stimulus.type === 'puzzle') {
    const viewSize = Math.min(stimW, unit * 2.9, landscape ? height - 180 : height * 0.36);
    return <PuzzleStimulusView regions={stimulus.regions} targetIndex={stimulus.targetIndex} size={viewSize} />;
  }
  if (stimulus.type === 'hidden') return <HiddenStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'hiddenPaint') return <HiddenPaintStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'hiddenLetterFilter') return <HiddenLetterFilterStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'hiddenPictureKey') return <HiddenPictureKeyStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'hiddenArrowWalk') return <HiddenArrowWalkStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'count') return <CountStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'countObjects') return <CountObjectsStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'memoryItems') {
    const items = answerPhase && stimulus.after ? stimulus.after : stimulus.items;
    return <MemoryItemsStimulusView items={items} />;
  }
  if (stimulus.type === 'memorySequence') return <MemorySequenceStimulusView items={stimulus.items} />;
  if (stimulus.type === 'memoryPairs') {
    return answerPhase ? (
      <MemoryPairQueryView query={stimulus.query} />
    ) : (
      <MemoryPairsStimulusView pairs={stimulus.pairs} />
    );
  }
  if (stimulus.type === 'gridSequence') return <GridSequenceStimulusView items={stimulus.items} />;
  if (stimulus.type === 'gridAnalogy')
    return <GridAnalogyStimulusView a={stimulus.a} b={stimulus.b} c={stimulus.c} />;
  if (stimulus.type === 'rotationWheel')
    return (
      <RotationWheelStimulusView
        slices={stimulus.slices}
        direction={stimulus.direction}
        steps={stimulus.steps}
      />
    );
  if (stimulus.type === 'rotationTray')
    return <RotationTrayView items={stimulus.items} size={Math.min(200, stimW - 36)} />;
  if (stimulus.type === 'rotationSlide')
    return (
      <RotationSlideStimulusView
        size={stimulus.size}
        lit={stimulus.lit}
        color={stimulus.color}
        arrows={stimulus.arrows}
      />
    );
  if (stimulus.type === 'cipherSwap')
    return <CipherSwapStimulusView examples={stimulus.examples} query={stimulus.query} />;
  if (stimulus.type === 'cipherMultiStep')
    return (
      <CipherMultiStepStimulusView
        step1={stimulus.step1}
        step2={stimulus.step2}
        query={stimulus.query}
      />
    );
  if (stimulus.type === 'objectTransform')
    return <ObjectTransformStimulusView item={stimulus.item} mirrorLine={stimulus.mirrorLine} />;
  if (stimulus.type === 'scrambledPicture')
    return <ScrambledPictureStimulusView picture={stimulus.picture} order={stimulus.order} />;
  if (stimulus.type === 'missingPart')
    return <MissingPartStimulusView picture={stimulus.picture} hole={stimulus.hole} />;
  if (stimulus.type === 'pictureJigsaw')
    return (
      <PictureJigsawStimulusView
        picture={stimulus.picture}
        missingCell={stimulus.missingCell}
        tabs={stimulus.tabs}
      />
    );
  if (stimulus.type === 'piecePlace')
    return (
      <PiecePlaceStimulusView
        picture={stimulus.picture}
        holes={stimulus.holes}
        pieceCrop={stimulus.pieceCrop}
      />
    );
  if (stimulus.type === 'vectorShadow') return <VectorShadowStimulusView picture={stimulus.picture} />;
  if (stimulus.type === 'vectorShadowGroup')
    return <VectorShadowGroupStimulusView pictures={stimulus.pictures} />;
  if (stimulus.type === 'pictureShapes') return <PictureShapesStimulusView picture={stimulus.picture} />;
  if (stimulus.type === 'difference') return <DifferenceStimulusView {...stimulus} />;
  if (stimulus.type === 'differenceWhere') return <DifferenceWhereStimulusView {...stimulus} />;
  if (stimulus.type === 'ornament')
    return <OrnamentView items={stimulus.items} size={Math.min(168, unit * 2.1)} framed />;
  if (stimulus.type === 'constancy' || stimulus.type === 'constancyEmbedded')
    return <ScaledShapeView cells={stimulus.cells} scale={1} px={Math.min(stimW, unit * 2.8)} />;
  if (stimulus.type === 'span') return <SpanGridView size={stimulus.size} order={stimulus.order} px={Math.min(stimW, unit * 3.2)} />;
  if (stimulus.type === 'cubeNet') return <CubeNetStimulusView stimulus={stimulus} />;
  if (stimulus.type === 'path') return <PathStimulusView stimulus={stimulus} />;
  const size = Math.min(stimW, unit * (stimulus.type === 'memory' ? 3.2 : 2.8));
  if ((stimulus.type === 'shape' || stimulus.type === 'compoundShape') && stimulus.mirrorLine) {
    // Izgara + boşluk + ayna çizgisi + "ayna" etiketi stimW'ye sığmalı (telefonda etiket kenardan taşıyordu).
    const mirrorSize = Math.min(size, stimW - 110);
    const lineHeight = mirrorSize + 12;
    return (
      <View style={styles.mirrorWrap}>
        {stimulus.type === 'shape' ? (
          <GridView grid={stimulus.grid} size={mirrorSize} />
        ) : (
          <View
            accessible
            accessibilityLabel={describeCompoundShape(stimulus.shape)}
            style={[styles.gridFrame, { width: mirrorSize, height: mirrorSize, alignItems: 'center', justifyContent: 'center' }]}
          >
            <CompoundShapeView shape={stimulus.shape} size={Math.max(48, mirrorSize - 16)} />
          </View>
        )}
        <View accessible accessibilityLabel="Ayna sağ tarafta" style={styles.mirrorGroup}>
          <View style={[styles.mirrorBar, { height: lineHeight }]}>
            <Svg width={12} height={lineHeight}>
              <Line
                x1={6}
                y1={6}
                x2={6}
                y2={mirrorSize + 6}
                stroke={C.accent}
                strokeWidth={3.5}
                strokeDasharray="7,6"
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <View style={styles.mirrorBadge}>
            <Text style={styles.mirrorLabel}>Ayna</Text>
          </View>
        </View>
      </View>
    );
  }
  if (stimulus.type === 'compoundShape') {
    return (
      <View
        accessible
        accessibilityLabel={describeCompoundShape(stimulus.shape)}
        style={[styles.gridFrame, { width: size, height: size, alignItems: 'center', justifyContent: 'center' }]}
      >
        <CompoundShapeView shape={stimulus.shape} size={Math.max(48, size - 16)} />
      </View>
    );
  }
  return <GridView grid={stimulus.grid} size={size} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  analogyWrap: { alignItems: 'center' },
  analogyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  cell: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  cellMissing: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderStyle: 'dashed',
    borderBottomWidth: 2,
    shadowOpacity: 0,
    elevation: 0,
  },
  qmark: { color: C.accent, fontWeight: '800' },
  num: {
    color: C.text,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 2,
  },
  textCard: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    padding: S.lg,
    ...SHADOW.card,
  },
  textBody: { fontWeight: '700', color: C.text, textAlign: 'center' },
  cipherWrap: { alignItems: 'center', gap: S.md },
  cipherKeyBox: {
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.borderStrong,
    padding: S.sm,
    gap: S.xs,
    alignItems: 'center',
  },
  cipherSectionLabel: { ...T.caption, fontWeight: '700', color: C.muted },
  cipherKeyCard: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: C.border,
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
    ...SHADOW.card,
  },
  cipherKeyRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  cipherEq: { fontSize: 15, fontWeight: '700', color: C.muted },
  cipherDigit: { fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  cipherQueryBox: {
    backgroundColor: C.accentSoft,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: S.sm,
    paddingVertical: S.sm,
    gap: S.xs,
    alignItems: 'center',
  },
  cipherBadge: {
    backgroundColor: C.card,
    borderRadius: R.pill,
    borderWidth: 1.5,
    borderColor: C.accent,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  cipherBadgeText: { ...T.caption, fontWeight: '700', color: C.accent },
  cipherNumberCard: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    paddingHorizontal: S.lg,
    paddingVertical: S.xs,
    ...SHADOW.card,
  },
  cipherNumberText: {
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: 4,
  },
  mirrorWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mirrorGroup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mirrorBar: {
    width: 12,
    borderRadius: R.pill,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirrorBadge: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
    borderWidth: 1.5,
    borderRadius: R.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mirrorLabel: { ...T.label, color: C.accent },
  gridFrame: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    padding: 6,
    ...SHADOW.card,
  },
  gridCell: {
    flex: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
  },
  gridCellLit: {
    backgroundColor: C.lit,
    borderColor: C.primaryDark,
  },
});
