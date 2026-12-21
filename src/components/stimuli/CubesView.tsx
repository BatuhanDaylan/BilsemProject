import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Polygon } from 'react-native-svg';

import type { ColorKey, CubeAt } from '@/core/types';

import { C, R, SHADOW, useLayout } from '../theme';

const DX = 26;
const DY = 15;
const DZ = 30;

const TOP_FILL = '#EAF4FC';
const LEFT_FILL = '#9AC2E4';
const RIGHT_FILL = '#4E80B2';
const EDGE_STROKE = '#233D5A';

export function describeCubes(heights: number[][]): string {
  return `${heights.length}x${heights[0]?.length ?? 0} tabanlı izometrik küp yapısı`;
}

type CubePos = { r: number; c: number; z: number; cx: number; cy: number };

/** Boyalı küpler: [üst, sol, sağ] yüz tonları (varsayılan mavi küple aynı ışık yönü). */
const PAINT: Partial<Record<ColorKey, [string, string, string]>> = {
  red: ['#FF9C8F', '#E8503F', '#B02A1C'],
  green: ['#8FE3C8', '#2DB88F', '#00785A'],
  orange: ['#FFDC8A', '#F6B02E', '#C27C00'],
};

/** Tabanın köşe noktası → çizim koordinatı (r, c, z küp birimi). */
const corner = (r: number, c: number, z: number) => [(c - r) * DX, (c + r - 1) * DY - z * DZ] as const;

type CubesProps = { heights?: number[][]; cubes?: readonly CubeAt[]; colors?: Record<string, ColorKey>; box?: number };

export function CubesSvg({ heights = [], cubes: free, colors, box, maxW, maxH }: CubesProps & { maxW: number; maxH: number }) {
  // Ressam algoritması: arkadan öne (r artar, c artar) ve alttan üste (z artar).
  const list = free ?? heights.flatMap((row, r) => row.flatMap((h, c) => Array.from({ length: h }, (_, z) => [r, c, z] as const)));
  const cubes: CubePos[] = [...list]
    .sort((p, q) => p[0] + p[1] + p[2] - (q[0] + q[1] + q[2]))
    .map(([r, c, z]) => ({ r, c, z, cx: (c - r) * DX, cy: (c + r) * DY - (z + 1) * DZ }));
  const xs = cubes.flatMap(({ cx }) => [cx - DX, cx + DX]);
  const ys = cubes.flatMap(({ cy }) => [cy - DY, cy + DY + DZ]);
  if (box) {
    xs.push(-box * DX, box * DX);
    ys.push(-DY - box * DZ, (2 * box - 1) * DY);
  }
  const pad = 10;
  const vbX = Math.min(...xs) - pad;
  const vbY = Math.min(...ys) - pad;
  const vbW = Math.max(...xs) - vbX + pad;
  const vbH = Math.max(...ys) - vbY + pad;
  const scale = Math.min(maxW / vbW, maxH / vbH);

  // Tamamlanacak büyük küpün kesikli kenarları: arkadakiler küplerden önce, öndekiler sonra çizilir.
  const n = box ?? 0;
  const edges = (list: [number[], number[]][]) =>
    list.map(([a, b]) => {
      const [x1, y1] = corner(a[0], a[1], a[2]);
      const [x2, y2] = corner(b[0], b[1], b[2]);
      return (
        <Line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.accent} strokeWidth={2.4} strokeDasharray="6 5" strokeLinecap="round" />
      );
    });

  return (
    <Svg width={Math.round(vbW * scale)} height={Math.round(vbH * scale)} viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}>
      {box ? edges([[[0, 0, 0], [n, 0, 0]], [[0, 0, 0], [0, n, 0]], [[0, 0, 0], [0, 0, n]]]) : null}
      {cubes.map(({ r, c, z, cx, cy }) => {
        const [top, left, right] = PAINT[colors?.[`${r},${c},${z}`] ?? 'blue'] ?? [TOP_FILL, LEFT_FILL, RIGHT_FILL];
        const face = { stroke: EDGE_STROKE, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
        return (
          <G key={`${r}-${c}-${z}`}>
            <Polygon points={`${cx},${cy - DY} ${cx + DX},${cy} ${cx},${cy + DY} ${cx - DX},${cy}`} fill={top} {...face} />
            <Polygon
              points={`${cx - DX},${cy} ${cx},${cy + DY} ${cx},${cy + DY + DZ} ${cx - DX},${cy + DZ}`}
              fill={left}
              {...face}
            />
            <Polygon
              points={`${cx + DX},${cy} ${cx + DX},${cy + DZ} ${cx},${cy + DY + DZ} ${cx},${cy + DY}`}
              fill={right}
              {...face}
            />
          </G>
        );
      })}
      {box
        ? edges([
            [[n, 0, 0], [n, n, 0]], [[0, n, 0], [n, n, 0]], [[n, 0, 0], [n, 0, n]], [[0, n, 0], [0, n, n]], [[n, n, 0], [n, n, n]],
            [[0, 0, n], [n, 0, n]], [[0, 0, n], [0, n, n]], [[n, 0, n], [n, n, n]], [[0, n, n], [n, n, n]],
          ])
        : null}
    </Svg>
  );
}

export function CubesStimulusView({ heights, cubes, colors, box }: CubesProps) {
  const { stimW, landscape, height } = useLayout();
  const maxH = landscape ? Math.min(height - 220, 240) : Math.min(height * 0.34, 230);
  return (
    <View accessible accessibilityLabel={heights ? describeCubes(heights) : `${cubes?.length} küplü yapı`} style={styles.frame}>
      <CubesSvg heights={heights} cubes={cubes} colors={colors} box={box} maxW={Math.min(stimW - 24, 280)} maxH={maxH} />
    </View>
  );
}

/** Kuşbakışı plan: her karede üst üste küp sayısı (boş kare = küp yok). */
export function HeightPlanView({ heights, size }: { heights: number[][]; size: number }) {
  const cell = Math.floor(size / heights.length);
  return (
    <View accessible accessibilityLabel={`Plan: ${heights.map((row) => row.join(' ')).join(', ')}`}>
      {heights.map((row, r) => (
        <View key={r} style={styles.planRow}>
          {row.map((v, c) => (
            <View key={c} style={[styles.planCell, { width: cell, height: cell }, v === 0 && styles.planEmpty]}>
              {v > 0 ? <Text style={[styles.planText, { fontSize: cell * 0.5 }]}>{v}</Text> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  planRow: { flexDirection: 'row' },
  planCell: { borderWidth: 1.5, borderColor: EDGE_STROKE, backgroundColor: TOP_FILL, alignItems: 'center', justifyContent: 'center' },
  planEmpty: { backgroundColor: 'transparent', borderColor: C.border },
  planText: { fontWeight: '800', color: EDGE_STROKE },
});
