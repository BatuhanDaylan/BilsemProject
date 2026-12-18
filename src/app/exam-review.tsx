import { Redirect } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/BackHeader';
import { ReviewQuestion } from '@/components/ReviewQuestion';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { reviewStatus, type ReviewStatus } from '@/core/exam';
import { useProgress } from '@/state/progress';

type Filter = 'all' | ReviewStatus;

const FILTER_LABELS: Record<Filter, string> = { all: 'Hepsi', correct: 'Doğru', wrong: 'Yanlış', blank: 'Boş' };
const STATUS_TONE: Record<ReviewStatus, { bg: string; fg: string; text: string }> = {
  correct: { bg: C.successBg, fg: C.success, text: '✓ Doğru' },
  wrong: { bg: C.dangerBg, fg: C.danger, text: '✕ Yanlış' },
  blank: { bg: C.surface, fg: C.muted, text: 'Boş' },
};
const MAX_WIDTH = 640;

/** Cevaplarım (Plus tarzı): son denemenin soruları, doğru şık ve çocuğun cevabı; Hepsi/Doğru/Yanlış/Boş süzgeci. */
export default function ExamReview() {
  const { lastSession } = useProgress();
  const { width } = useLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const exam = lastSession?.exam;
  if (!exam) return <Redirect href="/" />;

  const rows = exam.items.map((item, i) => ({ ...item, no: i + 1, status: reviewStatus(item) }));
  const count = (f: Filter) => (f === 'all' ? rows.length : rows.filter((r) => r.status === f).length);
  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const pagePad = width < 420 ? S.md : S.lg;
  const cardWidth = Math.min(width, MAX_WIDTH) - pagePad * 2 - S.md * 2;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={shown}
        keyExtractor={(r) => String(r.no)}
        contentContainerStyle={[styles.page, { padding: pagePad }]}
        initialNumToRender={3}
        windowSize={5}
        ListHeaderComponent={
          <View style={styles.head}>
            <BackHeader
              title="Cevaplarım"
              subtitle={`${count('correct')} doğru · ${count('wrong')} yanlış · ${count('blank')} boş`}
            />
            <View style={styles.tabs} accessibilityRole="tablist">
              {(Object.keys(FILTER_LABELS) as Filter[]).map((f) => (
                <Pressable
                  key={f}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: filter === f }}
                  onPress={() => setFilter(f)}
                  style={[styles.tab, filter === f ? styles.tabActive : null]}
                >
                  <Text style={[styles.tabText, filter === f ? styles.tabTextActive : null]} numberOfLines={1}>
                    {`${FILTER_LABELS[f]} ${count(f)}`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>Bu grupta soru yok.</Text>}
        renderItem={({ item }) => {
          const tone = STATUS_TONE[item.status];
          return (
            <View style={styles.item}>
              <View style={styles.itemHead}>
                <Text style={styles.itemNo}>{item.no}. soru</Text>
                <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.badgeText, { color: tone.fg }]}>{tone.text}</Text>
                </View>
              </View>
              <View style={styles.card}>
                <ReviewQuestion question={item.question} choice={item.choice} width={cardWidth} />
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', gap: S.lg, paddingBottom: S.xl },
  head: { gap: S.md },
  tabs: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: R.lg,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: S.sm, borderRadius: R.md, minHeight: 44, justifyContent: 'center' },
  tabActive: { backgroundColor: C.card, ...SHADOW.card },
  tabText: { ...T.caption, fontWeight: '700' },
  tabTextActive: { color: C.text },
  empty: { ...T.body, color: C.muted, textAlign: 'center', marginTop: S.lg },
  item: { gap: S.sm },
  itemHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemNo: { ...T.label },
  badge: { borderRadius: R.pill, paddingHorizontal: S.sm + 2, paddingVertical: 4 },
  badgeText: { fontSize: 14, fontWeight: '800' },
  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.md,
    ...SHADOW.card,
  },
});
