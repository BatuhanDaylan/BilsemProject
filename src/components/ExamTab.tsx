import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EXAM_DENEME_COUNT, EXAM_LENGTH, examStars } from '@/core/exam';
import { useProgress } from '@/state/progress';

import { StarIcon } from './HomeIcons';
import { C, R, S, SHADOW, T } from './theme';

export type ExamTabProps = {
  landscape: boolean;
  narrow: boolean;
  onOpenExam: (deneme: number) => void;
};

const DENEMELER = Array.from({ length: EXAM_DENEME_COUNT }, (_, i) => i + 1);

/** Deneme sekmesi: numaralı denemelerin listesi (Plus tarzı); karta dokununca giriş sayfası açılır. */
export function ExamTab({ landscape, onOpenExam }: ExamTabProps) {
  const { examBest } = useProgress();
  return (
    <View style={styles.root}>
      <Text style={styles.subtitle}>
        Her deneme {EXAM_LENGTH} soru. Her sorunun süresi var, geri dönüş yok.
      </Text>

      <View style={[styles.list, landscape ? styles.listLandscape : null]}>
        {DENEMELER.map((n) => {
          const best = examBest[n];
          const solved = best !== undefined;
          const stars = solved ? examStars(best) : 0;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${n}. Deneme, ${EXAM_LENGTH} soru, ${solved ? `en iyi sonucun ${best} doğru, ${stars} yıldız` : 'henüz çözülmedi'}`}
              onPress={() => onOpenExam(n)}
              style={({ pressed }) => [
                styles.item,
                landscape ? styles.itemLandscape : null,
                pressed ? styles.itemPressed : null,
              ]}
            >
              <View style={styles.num}>
                <Text style={styles.numText}>{n}</Text>
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemTitle}>{n}. Deneme</Text>
                <Text style={styles.itemSub}>
                  {solved ? `En iyi: ${best}/${EXAM_LENGTH}` : `${EXAM_LENGTH} soru · Henüz çözülmedi`}
                </Text>
              </View>
              {solved ? (
                <View style={styles.stars}>
                  {[0, 1, 2].map((i) => (
                    <StarIcon key={i} size={18} filled={i < stars} />
                  ))}
                </View>
              ) : null}
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tipBox}>
        <Text style={styles.tipText}>
          İpucu: Gerçek BİLSEM sınavı tablette yatay uygulanır. Tabletin varsa yatay tutarak çözebilirsin.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', gap: S.md },
  subtitle: { ...T.body, color: C.muted },
  list: { gap: S.sm },
  listLandscape: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    minHeight: 72,
    ...SHADOW.card,
  },
  itemLandscape: { flexBasis: '47%', flexGrow: 1 },
  itemPressed: { borderColor: C.primary, backgroundColor: C.primarySoft, transform: [{ scale: 0.98 }] },
  num: {
    width: 48,
    height: 48,
    borderRadius: R.pill,
    backgroundColor: C.warmSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 24, fontWeight: '800', color: C.primary },
  itemBody: { flex: 1, minWidth: 0, gap: 2 },
  itemTitle: { ...T.label, fontSize: 18 },
  itemSub: { ...T.caption },
  stars: { flexDirection: 'row', gap: 2 },
  chevron: { fontSize: 28, lineHeight: 30, color: C.muted, fontWeight: '700' },
  tipBox: {
    backgroundColor: C.warmSoft,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
  },
  tipText: { ...T.caption, color: C.warmText, fontWeight: '600' },
});
