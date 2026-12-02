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
  const [selected, setSelected] = useState(Math.max(0, daily.length - 1)); // bugün
  const hasAny = daily.some((d) => d.attempts > 0);

  if (daily.length === 0 || !hasAny) {
    return (
      <View style={styles.emptyBox} accessible>
        <Text style={styles.emptyText}>
          Son 7 günde henüz çalışma kaydı yok. İlk çalışma tamamlandığında günlük grafik burada görünecek.
        </Text>
      </View>
    );
  }

  const max = Math.max(1, ...daily.map((d) => d.attempts));
  const sel = daily[selected] ?? daily[daily.length - 1];
  const selPct = sel.attempts ? Math.round((100 * sel.correct) / sel.attempts) : 0;

  return (
    <View style={styles.wrap} accessibilityLabel="Son 7 günün günlük çalışma grafiği">
      <View style={styles.columns}>
        {daily.map((d, i) => {
          const isSelected = i === selected;
          const h = d.attempts ? Math.max(10, (d.attempts / max) * HEIGHT) : 4; // boş gün: taban çizgisi
          return (
            <Pressable
              key={d.day}
              onPress={() => setSelected(i)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${d.label}: ${d.attempts ? `${d.attempts} soru, ${d.correct} doğru` : 'çalışma yok'}`}
              style={({ pressed }) => [
                styles.slot,
                isSelected && styles.slotSelected,
                pressed && styles.slotPressed,
              ]}
            >
              <View style={styles.barArea}>
                {d.attempts > 0 ? (
                  <Text style={[styles.barCount, isSelected && styles.barCountSelected]} numberOfLines={1}>
                    {d.attempts}
                  </Text>
                ) : null}
                <View
                  style={[
                    styles.bar,
                    { height: h },
                    !d.attempts && styles.empty,
                    isSelected && d.attempts > 0 && styles.barSelected,
                  ]}
                />
              </View>
              <View style={[styles.labelPill, isSelected && styles.labelPillSelected]}>
                <Text style={[styles.label, isSelected && styles.labelSelected]} numberOfLines={1}>
                  {d.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.captionPill} accessibilityLiveRegion="polite">
        <Text style={styles.caption}>
          {sel.label}:{' '}
          {sel.attempts ? `${sel.attempts} soru · ${sel.correct} doğru (%${selPct})` : 'çalışma yok'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.sm },
  emptyBox: {
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.lg,
    paddingHorizontal: S.md,
    paddingVertical: S.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: HEIGHT + 32,
  },
  emptyText: {
    ...T.caption,
    textAlign: 'center',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 4,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: R.md,
    gap: S.xs,
    minHeight: HEIGHT + 48,
  },
  slotSelected: {
    backgroundColor: C.primarySoft,
  },
  slotPressed: {
    opacity: 0.78,
  },
  barArea: {
    height: HEIGHT + 20,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 3,
    borderBottomWidth: 2,
    borderBottomColor: C.border,
    paddingBottom: 2,
  },
  barCount: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: C.muted,
    fontVariant: ['tabular-nums'],
  },
  barCountSelected: {
    color: C.primary,
  },
  bar: {
    width: '72%',
    maxWidth: 32,
    backgroundColor: C.primary,
    borderTopLeftRadius: R.sm,
    borderTopRightRadius: R.sm,
    opacity: 0.45,
  },
  barSelected: {
    opacity: 1,
  },
  empty: {
    backgroundColor: C.borderStrong,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    opacity: 1,
  },
  labelPill: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: R.sm,
  },
  labelPillSelected: {
    backgroundColor: C.primary,
  },
  label: {
    ...T.caption,
    textAlign: 'center',
  },
  labelSelected: {
    color: C.primaryText,
    fontWeight: '700',
  },
  captionPill: {
    alignSelf: 'center',
    backgroundColor: C.surface,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    borderRadius: R.pill,
  },
  caption: { ...T.caption, color: C.text, fontWeight: '600', textAlign: 'center', fontVariant: ['tabular-nums'] },
});
