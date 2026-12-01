import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Report } from '@/core/report';

import { C, R, S, T } from './theme';

const HEIGHT = 120;

/**
 * Son 7 günün soru sayısı. Tek seri → lejant yok (başlık söyler); her çubukta sayı yazmak yerine
 * dokununca o günün değeri çıkar. Ekran okuyucu için her çubuğun etiketi var.
 */
export function DailyBars({ daily }: { daily: Report['daily'] }) {
  const [selected, setSelected] = useState(daily.length - 1); // bugün
  const max = Math.max(1, ...daily.map((d) => d.attempts));
  const sel = daily[selected];

  return (
    <View style={styles.wrap}>
      <View style={styles.plot}>
        {daily.map((d, i) => {
          const h = d.attempts ? Math.max(8, (d.attempts / max) * HEIGHT) : 3; // boş gün: taban çizgisi
          return (
            <Pressable
              key={d.day}
              onPress={() => setSelected(i)}
              accessibilityRole="button"
              accessibilityLabel={`${d.label}: ${d.attempts} soru, ${d.correct} doğru`}
              style={styles.slot}
            >
              <View
                style={[
                  styles.bar,
                  { height: h },
                  !d.attempts && styles.empty,
                  i === selected && d.attempts > 0 && styles.barSelected,
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.labels}>
        {daily.map((d, i) => (
          <Text key={d.day} style={[styles.label, i === selected && styles.labelSelected]}>
            {d.label}
          </Text>
        ))}
      </View>
      <View style={styles.captionPill}>
        <Text style={styles.caption}>
          {sel.label}: {sel.attempts ? `${sel.attempts} soru, ${sel.correct} doğru` : 'çalışma yok'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.sm },
  plot: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4, // çubuklar arası yüzey boşluğu
    borderBottomWidth: 2,
    borderColor: C.border,
  },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 4 }, // dokunma alanı çubuktan büyük
  bar: {
    backgroundColor: C.primary,
    borderTopLeftRadius: R.sm,
    borderTopRightRadius: R.sm,
    opacity: 0.45,
  },
  barSelected: {
    opacity: 1,
  },
  empty: {
    backgroundColor: C.border,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    opacity: 1,
  },
  labels: { flexDirection: 'row', gap: 4 },
  label: { flex: 1, textAlign: 'center', ...T.caption },
  labelSelected: { color: C.primary, fontWeight: '700' },
  captionPill: {
    alignSelf: 'center',
    backgroundColor: C.surface,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.pill,
  },
  caption: { ...T.caption, color: C.text, fontWeight: '600', textAlign: 'center' },
});
