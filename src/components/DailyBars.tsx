import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Report } from '@/core/report';

import { C } from './theme';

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
    <View style={{ gap: 10 }}>
      <View style={styles.plot}>
        {daily.map((d, i) => {
          const h = d.attempts ? Math.max(6, (d.attempts / max) * HEIGHT) : 2; // boş gün: taban çizgisi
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
      <Text style={styles.caption}>
        {sel.label}: {sel.attempts ? `${sel.attempts} soru, ${sel.correct} doğru` : 'çalışma yok'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2, // çubuklar arası yüzey boşluğu
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 4 }, // dokunma alanı çubuktan büyük
  bar: { backgroundColor: C.primary, borderTopLeftRadius: 4, borderTopRightRadius: 4, opacity: 0.75 },
  barSelected: { opacity: 1 },
  empty: { backgroundColor: C.border, opacity: 1 },
  labels: { flexDirection: 'row', gap: 2 },
  label: { flex: 1, textAlign: 'center', fontSize: 13, color: C.muted },
  labelSelected: { color: C.text, fontWeight: '700' },
  caption: { fontSize: 15, color: C.text, textAlign: 'center' },
});
