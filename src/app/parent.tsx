import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyBars } from '@/components/DailyBars';
import { C, useLayout } from '@/components/theme';
import { Button } from '@/components/ui';
import { isSkillVisible } from '@/core/bank';
import { buildReport, type Report, type Trend } from '@/core/report';
import { SKILL_LABELS } from '@/core/types';
import { fetchReport, listChildren, type Child } from '@/data/remote';
import { useBank } from '@/state/bank';
import { useSession } from '@/state/session';

const TREND_TEXT: Record<Exclude<Trend, null>, string> = { up: '↑ yükseliyor', down: '↓ düşüyor', flat: '→ aynı' };

/** Veli paneli: sayılar sunucuda cevap günlüğünden hesaplanır (tüm cihazlar dahil). */
export default function Parent() {
  const { child: active, selectChild } = useSession();
  const { landscape } = useLayout();
  const bank = useBank();
  const [children, setChildren] = useState<Child[] | null>(null);
  const [childId, setChildId] = useState<string | null>(active?.id ?? null);
  const [report, setReport] = useState<{ id: string; data: Report } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    listChildren()
      .then((list) => {
        setChildren(list);
        setChildId((cur) => cur ?? list[0]?.id ?? null);
      })
      .catch(() => setError('Çocuklar yüklenemedi. İnternet bağlantını kontrol et.'));
  }, [reload]);

  useEffect(() => {
    if (!childId) return;
    let cancelled = false;
    fetchReport(childId)
      .then((raw) => !cancelled && setReport({ id: childId, data: buildReport(raw) }))
      .catch(() => !cancelled && setError('Rapor yüklenemedi. İnternet bağlantını kontrol et.'));
    return () => {
      cancelled = true;
    };
  }, [childId, reload]);

  const child = children?.find((c) => c.id === childId) ?? null;
  const data = report?.id === childId ? report.data : null; // eski çocuğun raporu bir an görünmesin

  const studyFocus = () => {
    if (!child || !data?.focus) return;
    selectChild(child);
    router.replace({ pathname: '/study', params: { focus: data.focus } });
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Veli paneli</Text>
          <Button title="Kapat" variant="ghost" onPress={() => router.back()} />
        </View>

        {children && children.length > 1 && (
          <View style={styles.tabs}>
            {children.map((c) => (
              <Pressable
                key={c.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: c.id === childId }}
                onPress={() => setChildId(c.id)}
                style={[styles.tab, c.id === childId && styles.tabOn]}
              >
                <Text style={[styles.tabText, c.id === childId && { color: C.primaryText }]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {error && (
          <View style={styles.card}>
            <Text style={styles.error}>{error}</Text>
            <Button
              title="Tekrar dene"
              variant="secondary"
              onPress={() => {
                setError(null);
                setReload((n) => n + 1);
              }}
            />
          </View>
        )}
        {children?.length === 0 && <Text style={styles.muted}>Henüz çocuk eklenmedi.</Text>}
        {!error && childId && !data && <ActivityIndicator color={C.primary} style={{ marginTop: 40 }} />}

        {data && child && (
          <>
            <View style={styles.tiles}>
              <Tile value={String(data.week.attempts)} label="soru (7 gün)" />
              <Tile value={data.week.accuracy === null ? '–' : `%${data.week.accuracy}`} label="doğru oranı" />
              <Tile value={`${data.week.activeDays}/7`} label="çalışılan gün" />
            </View>

            <View style={[styles.row, landscape && { flexDirection: 'row' }]}>
              <View style={[styles.card, landscape && { flex: 1 }]}>
                <Text style={styles.cardTitle}>Günlük soru sayısı</Text>
                <DailyBars daily={data.daily} />
              </View>

              <View style={[styles.card, landscape && { flex: 1 }]}>
                <Text style={styles.cardTitle}>Bu hafta</Text>
                {data.focus ? (
                  <>
                    <Text style={styles.body}>
                      {child.name} en çok <Text style={{ fontWeight: '700' }}>{SKILL_LABELS[data.focus]}</Text>{' '}
                      sorularında zorlanıyor. Kısa ve sık çalışmalar bu alanda en çok fark yaratır.
                    </Text>
                    <Button title={`${SKILL_LABELS[data.focus]} çalıştır`} onPress={studyFocus} />
                  </>
                ) : (
                  <Text style={styles.body}>
                    Öneri için bir becerinin en az 5 cevabı olmalı. {child.name} çalıştıkça burada odaklanılacak
                    alanı göstereceğiz.
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Beceriler (tüm zamanlar)</Text>
              {data.skills.filter((s) => isSkillVisible(s.skill, bank.length, s.attempts)).map((s) => (
                <View key={s.skill} style={styles.skillRow}>
                  <View style={styles.skillHead}>
                    <Text style={[styles.label, s.skill === data.focus && { color: C.danger }]}>
                      {s.label}
                      {s.skill === data.focus ? '  · odak alanı' : ''}
                    </Text>
                    <Text style={styles.muted}>
                      {s.accuracy === null ? 'henüz yok' : `%${s.accuracy} · ${s.attempts} soru`}
                      {s.trend ? `  ${TREND_TEXT[s.trend]}` : ''}
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${s.accuracy ?? 0}%` },
                        s.skill === data.focus && { backgroundColor: C.danger },
                      ]}
                    />
                  </View>
                </View>
              ))}
              <Text style={styles.note}>
                Sayılar {child.name} adına tüm cihazlarda verilen cevaplardan hesaplanır. Gidiş yönü son 7 günü
                öncesiyle karşılaştırır.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, maxWidth: 1000, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '800', color: C.text },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, borderWidth: 2, borderColor: C.primary },
  tabOn: { backgroundColor: C.primary },
  tabText: { fontSize: 16, fontWeight: '700', color: C.primary },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, backgroundColor: C.card, borderRadius: 18, borderWidth: 2, borderColor: C.border, padding: 16, gap: 2 },
  tileValue: { fontSize: 30, fontWeight: '800', color: C.text },
  row: { gap: 16 },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 2, borderColor: C.border, padding: 20, gap: 14 },
  cardTitle: { fontSize: 19, fontWeight: '700', color: C.text },
  body: { fontSize: 16, lineHeight: 23, color: C.text },
  skillRow: { gap: 6 },
  skillHead: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  label: { fontSize: 16, fontWeight: '600', color: C.text },
  muted: { fontSize: 14, color: C.muted },
  track: { height: 10, borderRadius: 5, backgroundColor: C.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: C.success },
  note: { fontSize: 13, color: C.muted, lineHeight: 18 },
  error: { fontSize: 16, color: C.danger },
});
