import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import type {
  JigsawEdge,
  JigsawEdges,
  JigsawTabs,
  PictureCrop,
  VectorPicture,
  VectorShape,
} from '@/core/types';

import { C, R, S, SHADOW, useLayout } from '../theme';

const SILHOUETTE_FILL = '#1E1B2E';

function shapeCenter(shape: VectorShape): [number, number] {
  if (shape.kind === 'rect') return [shape.x + shape.w / 2, shape.y + shape.h / 2];
  if (shape.kind === 'circle' || shape.kind === 'ellipse') return [shape.cx, shape.cy];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of shape.points) {
    sx += x;
    sy += y;
  }
  const n = Math.max(1, shape.points.length);
  return [sx / n, sy / n];
}

function renderVectorShape(shape: VectorShape, key: number, shadow: boolean) {
  const fill = shadow ? SILHOUETTE_FILL : shape.fill;
  const stroke = shadow ? SILHOUETTE_FILL : undefined;
  const strokeWidth = shadow ? 0.6 : undefined;
  const rot = 'rotate' in shape && shape.rotate ? shape.rotate : 0;
  const [cx, cy] = rot ? shapeCenter(shape) : [0, 0];
  const transform = rot ? `rotate(${rot} ${cx} ${cy})` : undefined;

  if (shape.kind === 'rect') {
    return (
      <Rect
        key={key}
        x={shape.x}
        y={shape.y}
        width={shape.w}
        height={shape.h}
        rx={shape.rx ?? 0}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        transform={transform}
      />
    );
  }
  if (shape.kind === 'circle') {
    return (
      <Circle
        key={key}
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (shape.kind === 'ellipse') {
    return (
      <Ellipse
        key={key}
        cx={shape.cx}
        cy={shape.cy}
        rx={shape.rx}
        ry={shape.ry}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        transform={transform}
      />
    );
  }
  return (
    <Polygon
      key={key}
      points={shape.points.map(([x, y]) => `${x},${y}`).join(' ')}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      transform={transform}
    />
  );
}

/**
 * 100×100 vektör resim görünümü: kırpma penceresi (`crop`) ve gölge modu (`shadow`) destekler.
 */
export function VectorPictureView({
  picture,
  size,
  crop,
  shadow = false,
}: {
  picture: VectorPicture;
  size: number;
  crop?: PictureCrop;
  shadow?: boolean;
}) {
  const vb = crop ? `${crop.x} ${crop.y} ${crop.size} ${crop.size}` : '0 0 100 100';
  return (
    <Svg width={size} height={size} viewBox={vb}>
      {!shadow && picture.bg ? <Rect x={0} y={0} width={100} height={100} fill={picture.bg} /> : null}
      {picture.shapes.map((shape, i) => renderVectorShape(shape, i, shadow))}
    </Svg>
  );
}

// --- Yapboz kenar yolu üreticisi (komşu kenarlar birebir kenetlenir) --------

function jigsawEdgeSegment(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  edge: JigsawEdge,
): string {
  if (edge === 0) return `L ${bx} ${by}`;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const tx = dx / len;
  const ty = dy / len;
  // Saat yönü çevrim için dışa bakan normal: (ty, -tx)
  const nx = ty * edge * len;
  const ny = -tx * edge * len;
  const pt = (t: number, n: number) =>
    `${(ax + dx * t + nx * n).toFixed(2)} ${(ay + dy * t + ny * n).toFixed(2)}`;
  return [
    `L ${pt(0.36, 0)}`,
    `C ${pt(0.3, 0.24)}, ${pt(0.4, 0.24)}, ${pt(0.5, 0.24)}`,
    `C ${pt(0.6, 0.24)}, ${pt(0.7, 0.24)}, ${pt(0.64, 0)}`,
    `L ${bx.toFixed(2)} ${by.toFixed(2)}`,
  ].join(' ');
}

function jigsawPiecePath(x0: number, y0: number, s: number, edges: JigsawEdges): string {
  const [top, right, bottom, left] = edges;
  const x1 = x0 + s;
  const y1 = y0 + s;
  return [
    `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
    jigsawEdgeSegment(x0, y0, x1, y0, top),
    jigsawEdgeSegment(x1, y0, x1, y1, right),
    jigsawEdgeSegment(x1, y1, x0, y1, bottom),
    jigsawEdgeSegment(x0, y1, x0, y0, left),
    'Z',
  ].join(' ');
}

function cellEdgesOf(tabs: JigsawTabs, cell: number): JigsawEdges {
  const r = Math.floor(cell / 3);
  const c = cell % 3;
  const top = r === 0 ? 0 : ((-tabs.h[r - 1][c]) as JigsawEdge);
  const right = c === 2 ? 0 : tabs.v[r][c];
  const bottom = r === 2 ? 0 : tabs.h[r][c];
  const left = c === 0 ? 0 : ((-tabs.v[r][c - 1]) as JigsawEdge);
  return [top, right, bottom, left];
}

// --- 1. assemble:scrambled-picture ------------------------------------------

const QUADRANTS: readonly PictureCrop[] = [
  { x: 0, y: 0, size: 50 },
  { x: 50, y: 0, size: 50 },
  { x: 0, y: 50, size: 50 },
  { x: 50, y: 50, size: 50 },
];

export function ScrambledPictureStimulusView({
  picture,
  order,
}: {
  picture: VectorPicture;
  order: [number, number, number, number];
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const frameSize = Math.min(stimW, unit * 2.8, landscape ? height - 180 : height * 0.36);
  const gap = 6;
  const tileSize = Math.floor((frameSize - 20 - gap) / 2);

  return (
    <View
      accessible
      accessibilityLabel="Karışık yerleştirilmiş 4 resim parçası"
      style={styles.frame}
    >
      <View style={{ gap }}>
        {[0, 1].map((row) => (
          <View key={row} style={{ flexDirection: 'row', gap }}>
            {[0, 1].map((col) => {
              const qIdx = order[row * 2 + col];
              return (
                <View key={col} style={styles.tileBox}>
                  <VectorPictureView picture={picture} size={tileSize} crop={QUADRANTS[qIdx]} />
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

// --- 2. closure:missing-part ------------------------------------------------

export function MissingPartStimulusView({
  picture,
  hole,
}: {
  picture: VectorPicture;
  hole: PictureCrop;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const frameSize = Math.min(stimW, unit * 2.8, landscape ? height - 180 : height * 0.36);
  const innerSize = Math.max(120, Math.floor(frameSize - 16));

  return (
    <View
      accessible
      accessibilityLabel={`Bir bölümü eksik ${picture.label} resmi`}
      style={[styles.frame, { width: innerSize + 16, height: innerSize + 16 }]}
    >
      <Svg width={innerSize} height={innerSize} viewBox="0 0 100 100">
        {picture.bg ? <Rect x={0} y={0} width={100} height={100} fill={picture.bg} /> : null}
        {picture.shapes.map((shape, i) => renderVectorShape(shape, i, false))}
        <Rect
          x={hole.x}
          y={hole.y}
          width={hole.size}
          height={hole.size}
          rx={2}
          fill={C.card}
          stroke={C.primary}
          strokeWidth={2.2}
          strokeDasharray="4,3"
        />
        <SvgText
          x={hole.x + hole.size / 2}
          y={hole.y + hole.size / 2 + 6}
          textAnchor="middle"
          fontSize={hole.size * 0.5}
          fontWeight="800"
          fill={C.primary}
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

export function PictureCropChoiceView({
  picture,
  crop,
  size,
}: {
  picture: VectorPicture;
  crop: PictureCrop;
  size: number;
}) {
  return (
    <View style={styles.cropOption}>
      <VectorPictureView picture={picture} size={size} crop={crop} />
    </View>
  );
}

// --- 3. puzzle:picture-jigsaw -----------------------------------------------

export function PictureJigsawStimulusView({
  picture,
  missingCell,
  tabs,
}: {
  picture: VectorPicture;
  missingCell: number;
  tabs: JigsawTabs;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const frameSize = Math.min(stimW, unit * 2.9, landscape ? height - 180 : height * 0.36);
  const innerSize = Math.max(130, Math.floor(frameSize - 16));
  const s = 100 / 3;
  const mr = Math.floor(missingCell / 3);
  const mc = missingCell % 3;
  const missingEdges = cellEdgesOf(tabs, missingCell);
  const missingPath = jigsawPiecePath(mc * s, mr * s, s, missingEdges);

  // İç kesim çizgileri (6 dikey + 6 yatay)
  const cutPaths: string[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const x = (c + 1) * s;
      const y0 = r * s;
      const y1 = (r + 1) * s;
      cutPaths.push(`M ${x.toFixed(2)} ${y0.toFixed(2)} ${jigsawEdgeSegment(x, y0, x, y1, tabs.v[r][c])}`);
    }
  }
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const y = (r + 1) * s;
      const x0 = c * s;
      const x1 = (c + 1) * s;
      cutPaths.push(`M ${x0.toFixed(2)} ${y.toFixed(2)} ${jigsawEdgeSegment(x0, y, x1, y, (-tabs.h[r][c]) as JigsawEdge)}`);
    }
  }

  return (
    <View
      accessible
      accessibilityLabel={`3x3 resimli yapboz, bir parça eksik`}
      style={[styles.frame, { width: innerSize + 16, height: innerSize + 16 }]}
    >
      <Svg width={innerSize} height={innerSize} viewBox="0 0 100 100">
        {picture.bg ? <Rect x={0} y={0} width={100} height={100} fill={picture.bg} /> : null}
        {picture.shapes.map((shape, i) => renderVectorShape(shape, i, false))}
        {cutPaths.map((d, i) => (
          <Path key={i} d={d} fill="none" stroke="rgba(31,26,51,0.45)" strokeWidth={1.1} />
        ))}
        <Path
          d={missingPath}
          fill={C.card}
          stroke={C.primary}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <SvgText
          x={mc * s + s / 2}
          y={mr * s + s / 2 + 5}
          textAnchor="middle"
          fontSize={16}
          fontWeight="800"
          fill={C.primary}
        >
          ?
        </SvgText>
      </Svg>
    </View>
  );
}

export function JigsawPieceChoiceView({
  picture,
  cell,
  edges,
  size,
}: {
  picture: VectorPicture;
  cell: number;
  edges: JigsawEdges;
  size: number;
}) {
  const clipId = useId();
  const s = 100 / 3;
  const r = Math.floor(cell / 3);
  const c = cell % 3;
  const x0 = c * s;
  const y0 = r * s;
  const pad = s * 0.28;
  const path = jigsawPiecePath(x0, y0, s, edges);

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${(x0 - pad).toFixed(2)} ${(y0 - pad).toFixed(2)} ${(s + 2 * pad).toFixed(2)} ${(s + 2 * pad).toFixed(2)}`}
    >
      <Defs>
        <ClipPath id={clipId}>
          <Path d={path} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        {picture.bg ? <Rect x={0} y={0} width={100} height={100} fill={picture.bg} /> : null}
        {picture.shapes.map((shape, i) => renderVectorShape(shape, i, false))}
      </G>
      <Path d={path} fill="none" stroke={C.text} strokeWidth={1.2} strokeLinejoin="round" />
    </Svg>
  );
}

// --- 4. puzzle:piece-place --------------------------------------------------

export function PiecePlaceStimulusView({
  picture,
  holes,
  pieceCrop,
}: {
  picture: VectorPicture;
  holes: [number, number, number, number];
  pieceCrop: PictureCrop;
}) {
  const { stimW, unit, landscape, height } = useLayout();
  const maxBoard = Math.min(stimW - 16, unit * 2.5, landscape ? height - 240 : height * 0.3);
  const boardSize = Math.max(120, Math.floor(maxBoard));
  const pieceSize = Math.max(58, Math.min(82, Math.floor(boardSize * 0.42)));
  const s = 100 / 3;

  return (
    <View style={styles.piecePlaceWrap}>
      <View
        accessible
        accessibilityLabel="1'den 4'e numaralı dört boşluğu olan resim"
        style={[styles.frame, { width: boardSize + 14, height: boardSize + 14 }]}
      >
        <Svg width={boardSize} height={boardSize} viewBox="0 0 100 100">
          {picture.bg ? <Rect x={0} y={0} width={100} height={100} fill={picture.bg} /> : null}
          {picture.shapes.map((shape, i) => renderVectorShape(shape, i, false))}
          {/* 3×3 hafif ızgara çizgileri */}
          {[1, 2].map((k) => (
            <G key={k}>
              <Rect x={k * s - 0.35} y={0} width={0.7} height={100} fill="rgba(31,26,51,0.28)" />
              <Rect x={0} y={k * s - 0.35} width={100} height={0.7} fill="rgba(31,26,51,0.28)" />
            </G>
          ))}
          {holes.map((cell, idx) => {
            const r = Math.floor(cell / 3);
            const c = cell % 3;
            const x = c * s;
            const y = r * s;
            return (
              <G key={cell}>
                <Rect
                  x={x + 0.8}
                  y={y + 0.8}
                  width={s - 1.6}
                  height={s - 1.6}
                  rx={2}
                  fill={C.card}
                  stroke={C.primary}
                  strokeWidth={1.8}
                />
                <SvgText
                  x={x + s / 2}
                  y={y + s / 2 + 6}
                  textAnchor="middle"
                  fontSize={17}
                  fontWeight="800"
                  fill={C.primary}
                >
                  {idx + 1}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>

      <View
        accessible
        accessibilityLabel="Yerleştirilecek resim parçası"
        style={styles.pieceBelowCard}
      >
        <Text style={styles.pieceBelowLabel}>Parça</Text>
        <View style={styles.cropOption}>
          <VectorPictureView picture={picture} size={pieceSize} crop={pieceCrop} />
        </View>
      </View>
    </View>
  );
}

// --- 5. shadow:whose-shadow -------------------------------------------------

export function VectorShadowStimulusView({ picture }: { picture: VectorPicture }) {
  const { stimW, unit, landscape, height } = useLayout();
  const size = Math.min(stimW, unit * 2.7, landscape ? height - 180 : height * 0.35);
  const inner = Math.max(96, Math.floor(size - 16));
  return (
    <View
      accessible
      accessibilityLabel="Siyah resim gölgesi"
      style={[styles.frame, { width: inner + 16, height: inner + 16 }]}
    >
      <VectorPictureView picture={picture} size={inner} shadow />
    </View>
  );
}

// --- 6. shadow:group --------------------------------------------------------

export function VectorShadowGroupStimulusView({
  pictures,
}: {
  pictures: [VectorPicture, VectorPicture, VectorPicture];
}) {
  const { stimW, unit } = useLayout();
  const gap = 8;
  const itemSize = Math.max(64, Math.min(unit * 1.15, Math.floor((stimW - 24 - gap * 2) / 3)));
  return (
    <View
      accessible
      accessibilityLabel={`Üçlü resim grubu: ${pictures.map((p) => p.label).join(', ')}`}
      style={[styles.frame, styles.groupRow, { gap }]}
    >
      {pictures.map((pic, i) => (
        <View key={`${pic.id}-${i}`} style={styles.groupItem}>
          <VectorPictureView picture={pic} size={itemSize} />
        </View>
      ))}
    </View>
  );
}

export function VectorShadowGroupChoiceView({
  pictures,
  width,
  height,
}: {
  pictures: [VectorPicture, VectorPicture, VectorPicture];
  width: number;
  height: number;
}) {
  const gap = 4;
  const itemSize = Math.max(28, Math.min(Math.floor(height * 0.72), Math.floor((width - 16 - gap * 2) / 3)));
  return (
    <View style={[styles.groupRow, { gap }]}>
      {pictures.map((pic, i) => (
        <VectorPictureView key={`${pic.id}-${i}`} picture={pic} size={itemSize} shadow />
      ))}
    </View>
  );
}

// --- 7. count:picture-shapes ------------------------------------------------

export function PictureShapesStimulusView({ picture }: { picture: VectorPicture }) {
  const { stimW, unit, landscape, height } = useLayout();
  const size = Math.min(stimW, unit * 3.0, landscape ? height - 180 : height * 0.38);
  const inner = Math.max(120, Math.floor(size - 16));
  return (
    <View
      accessible
      accessibilityLabel={`Geometrik şekillerden oluşan ${picture.label} resmi`}
      style={[styles.frame, { width: inner + 16, height: inner + 16 }]}
    >
      <VectorPictureView picture={picture} size={inner} />
    </View>
  );
}

// --- Erişilebilirlik metinleri ----------------------------------------------

export function describeVectorPicture(picture: VectorPicture): string {
  return `${picture.label} resmi`;
}

export function describePictureCrop(picture: VectorPicture): string {
  return `${picture.label} resminden parça`;
}

export function describeJigsawPiece(picture: VectorPicture): string {
  return `${picture.label} yapboz parçası`;
}

export function describeShadowGroup(pictures: readonly VectorPicture[]): string {
  return `Üçlü gölge grubu: ${pictures.map((p) => p.label).join(', ')}`;
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  tileBox: {
    borderRadius: R.sm,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: C.borderStrong,
  },
  cropOption: {
    borderRadius: R.sm,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: C.borderStrong,
  },
  piecePlaceWrap: {
    alignItems: 'center',
    gap: S.sm,
  },
  pieceBelowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    ...SHADOW.card,
  },
  pieceBelowLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: C.muted,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupItem: {
    borderRadius: R.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
});
