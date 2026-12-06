import { StyleSheet, View } from 'react-native';
import Svg, { G, Polygon } from 'react-native-svg';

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

export function CubesStimulusView({ heights }: { heights: number[][] }) {
  const { stimW, landscape, height } = useLayout();
  const rows = heights.length;
  const cols = heights[0]?.length ?? 0;

  const cubes: CubePos[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  // Ressam algoritması: arkadan öne (r artar, c artar) ve alttan üste (z artar).
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = heights[r][c] ?? 0;
      for (let z = 0; z < h; z++) {
        const cx = (c - r) * DX;
        const cy = (c + r) * DY - (z + 1) * DZ;
        cubes.push({ r, c, z, cx, cy });
        if (cx - DX < minX) minX = cx - DX;
        if (cx + DX > maxX) maxX = cx + DX;
        if (cy - DY < minY) minY = cy - DY;
        if (cy + DY + DZ > maxY) maxY = cy + DY + DZ;
      }
    }
  }

  const pad = 10;
  const hasCubes = cubes.length > 0;
  const vbX = hasCubes ? minX - pad : 0;
  const vbY = hasCubes ? minY - pad : 0;
  const vbW = hasCubes ? maxX - minX + pad * 2 : 100;
  const vbH = hasCubes ? maxY - minY + pad * 2 : 100;

  const maxW = Math.min(stimW - 24, 280);
  const maxH = landscape ? Math.min(height - 220, 240) : Math.min(height * 0.34, 230);
  const scale = Math.max(0.4, Math.min(maxW / vbW, maxH / vbH));
  const svgW = Math.round(vbW * scale);
  const svgH = Math.round(vbH * scale);

  return (
    <View accessible accessibilityLabel={describeCubes(heights)} style={styles.frame}>
      <Svg width={svgW} height={svgH} viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}>
        {cubes.map(({ r, c, z, cx, cy }) => {
          const topPts = `${cx},${cy - DY} ${cx + DX},${cy} ${cx},${cy + DY} ${cx - DX},${cy}`;
          const leftPts = `${cx - DX},${cy} ${cx},${cy + DY} ${cx},${cy + DY + DZ} ${cx - DX},${cy + DZ}`;
          const rightPts = `${cx + DX},${cy} ${cx + DX},${cy + DZ} ${cx},${cy + DY + DZ} ${cx},${cy + DY}`;
          return (
            <G key={`${r}-${c}-${z}`}>
              <Polygon
                points={topPts}
                fill={TOP_FILL}
                stroke={EDGE_STROKE}
                strokeWidth={1.7}
                strokeLinejoin="round"
              />
              <Polygon
                points={leftPts}
                fill={LEFT_FILL}
                stroke={EDGE_STROKE}
                strokeWidth={1.7}
                strokeLinejoin="round"
              />
              <Polygon
                points={rightPts}
                fill={RIGHT_FILL}
                stroke={EDGE_STROKE}
                strokeWidth={1.7}
                strokeLinejoin="round"
              />
            </G>
          );
        })}
      </Svg>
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
});
