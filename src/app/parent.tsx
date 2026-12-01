import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyBars } from '@/components/DailyBars';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle } from '@/components/ui';
import { isSkillVisible } from '@/core/bank';
import { buildReport, type Report, type Trend } from '@/core/report';
import { SKILL_LABELS } from '@/core/types';
import { fetchReport, listChildren, type Child } from '@/data/remote';
import { useBank } from '@/state/bank';
import { useSession } from '@/state/session';

const TREND_TEXT: Record<Exclude<Trend, null>, string> = {
  up: '↑ yükseliyor',
  down: '↓ düşüyor',
  flat: '→ sabit',
};

const TREND_COLOR: Record<Exclude<Trend, null>, string> = {
  up: C.success,
  down: C.danger,
  flat: C.muted,
};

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
      .catch(() => setError('Çocuk profilleri yüklenemedi. İnternet bağlantınızı kontrol edin.'));
  }, [reload]);

  useEffect(() => {
    if (!childId) return;
    let cancelled = false;
    fetchReport(childId)
      .then((raw) => !cancelled && setReport({ id: childId, data: buildReport(raw) }))
      .catch(() => !cancelled && setError('Rapor yüklenemedi. İnternet bağlantınızı kontrol edin.'));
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
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <ScreenTitle
              title="Veli paneli"
              subtitle={child ? `${child.name} · ${child.grade}. sınıf ilerleme özeti` : 'Haftalık çalışma ve beceri özeti'}
            />
          </View>
          <Button title="Kapat" variant="ghost" onPress={() => router.back()} />
        </View>

        {children && children.length > 1 ? (
          <View style={styles.tabs}>
            {children.map((c) => {
              const selected = c.id === childId;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setChildId(c.id)}
                  style={[styles.tab, selected && styles.tabOn]}
                >
                  <Text style={[styles.tabText, selected && styles.tabTextOn]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {error ? (
          <Card>
            <Text style={styles.error}>{error}</Text>
            <Button
              title="Tekrar dene"
              variant="secondary"
              onPress={() => {
                setError(null);
                setReload((n) => n + 1);
              }}
            />
          </Card>
        ) : null}

        {children?.length === 0 ? (
          <Card>
            <Text style={styles.muted}>Henüz çocuk profili eklenmedi.</Text>
          </Card>
        ) : null}

        {!error && childId && !data ? <ActivityIndicator color={C.primary} style={styles.loader} /> : null}

        {data && child ? (
          <>
            <View style={styles.tiles}>
              <Tile value={String(data.week.attempts)} label="soru (son 7 gün)" />
              <Tile value={data.week.accuracy === null ? '–' : `%${data.week.accuracy}`} label="doğru oranı" />
              <Tile value={`${data.week.activeDays}/7`} label="çalışılan gün" />
            </View>

            <View style={[styles.row, landscape && styles.rowLandscape]}>
              <Card style={[styles.cardFlex, landscape && styles.half]}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>Günlük çalışma</Text>
                  <Text style={styles.muted}>Son 7 günde çözülen soru sayısı</Text>
                </View>
                <DailyBars daily={data.daily} />
              </Card>

              <Card style={[styles.cardFlex, landscape && styles.half]}>
                <Text style={styles.cardTitle}>Bu haftaki öneri</Text>
                {data.focus ? (
                  <>
                    <View style={styles.focusBadgeWrap}>
                      <Badge label={SKILL_LABELS[data.focus]} tone="danger" />
                    </View>
                    <Text style={styles.body}>
                      {child.name} bu hafta en çok{' '}
                      <Text style={styles.bold}>{SKILL_LABELS[data.focus]}</Text> sorularında zorlanıyor. Kısa ve
                      düzenli tekrarlar bu alanda belirgin ilerleme sağlar.
                    </Text>
                    <Button title={`${SKILL_LABELS[data.focus]} çalıştır`} onPress={studyFocus} />
                  </>
                ) : (
                  <Text style={styles.body}>
                    Öneri oluşturabilmemiz için bir beceride en az 5 cevap gerekiyor. {child.name} çalıştıkça
                    odaklanılacak alanı burada göstereceğiz.
                  </Text>
                )}
              </Card>
            </View>

            <Card>
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle}>Beceriler (tüm zamanlar)</Text>
                <Text style={styles.muted}>Doğru oranı ve son 7 günlük gidiş yönü</Text>
              </View>

              <View style={styles.skillList}>
                {data.skills
                  .filter((s) => isSkillVisible(s.skill, bank.length, s.attempts))
                  .map((s) => {
                    const isFocus = s.skill === data.focus;
                    const fillPct = s.accuracy ? Math.max(s.accuracy, 6) : 0;
                    return (
                      <View key={s.skill} style={styles.skillRow}>
                        <View style={styles.skillHead}>
                          <View style={styles.skillNameWrap}>
                            <Text style={[styles.label, isFocus && styles.labelFocus]}>{s.label}</Text>
                            {isFocus ? <Badge label="odak alanı" tone="danger" /> : null}
                          </View>
                          <View style={styles.statWrap}>
                            <Text style={styles.stat}>
                              {s.accuracy === null ? 'henüz yok' : `%${s.accuracy} · ${s.attempts} soru`}
                            </Text>
                            {s.trend ? (
                              <Text style={[styles.trend, { color: TREND_COLOR[s.trend] }]}>
                                {TREND_TEXT[s.trend]}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <View style={[styles.track, isFocus && styles.trackFocus]}>
                          {fillPct > 0 ? (
                            <View style={[styles.fill, { width: `${fillPct}%` }, isFocus && styles.fillFocus]} />
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
              </View>

              <Text style={styles.note}>
                Veriler {child.name} adına tüm cihazlarda verilen cevaplardan hesaplanır. Gidiş yönü son 7 günü önceki
                dönemle karşılaştırır. Yalnızca takma ad ve çalışma istatistikleri saklanır.
              </Text>
            </Card>
          </>
        ) : null}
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
  safe: { flex: 1 },
  page: {
    padding: S.lg,
    gap: S.md,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: S.sm,
  },
  headerTitle: {
    flex: 1,
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  tab: {
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  tabOn: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  tabText: {
    ...T.label,
    color: C.text,
  },
  tabTextOn: {
    color: C.primaryText,
  },
  loader: {
    marginTop: S.xl,
  },
  tiles: {
    flexDirection: 'row',
    gap: S.sm,
  },
  tile: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.md,
    gap: 2,
    ...SHADOW.card,
  },
  tileValue: {
    ...T.title,
    fontVariant: ['tabular-nums'],
  },
  row: {
    gap: S.md,
  },
  rowLandscape: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cardFlex: {
    justifyContent: 'space-between',
  },
  half: {
    flex: 1,
  },
  cardHead: {
    gap: 2,
  },
  cardTitle: {
    ...T.heading,
  },
  focusBadgeWrap: {
    alignItems: 'flex-start',
  },
  body: {
    ...T.body,
  },
  bold: {
    fontWeight: '700',
  },
  skillList: {
    gap: S.md,
  },
  skillRow: {
    gap: S.xs,
  },
  skillHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  skillNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  label: {
    ...T.label,
  },
  labelFocus: {
    color: C.danger,
  },
  statWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
  },
  stat: {
    ...T.caption,
    fontVariant: ['tabular-nums'],
  },
  trend: {
    ...T.caption,
    fontWeight: '700',
  },
  track: {
    height: 14,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  trackFocus: {
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  fill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.success,
  },
  fillFocus: {
    backgroundColor: C.danger,
  },
  muted: {
    ...T.caption,
  },
  note: {
    ...T.caption,
    borderTopWidth: 1.5,
    borderTopColor: C.border,
    paddingTop: S.sm,
  },
  error: {
    ...T.body,
    color: C.danger,
  },
});
