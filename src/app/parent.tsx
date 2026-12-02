import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyBars } from '@/components/DailyBars';
import { confirmDestructive, notify } from '@/components/dialogs';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, LoadingState, ScreenTitle } from '@/components/ui';
import { isSkillVisible } from '@/core/bank';
import { buildReport, type Report, type Trend } from '@/core/report';
import { afterChildDeleted } from '@/core/deletion';
import { clearProfile } from '@/core/storage';
import { SKILL_LABELS } from '@/core/types';
import { forgetOutbox, purgeChildFromOutbox } from '@/data/outbox';
import { deleteChild, deleteMyAccount, endLocalSession, fetchReport, listChildren, type Child } from '@/data/remote';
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
  const { child: active, selectChild, session } = useSession();
  const userId = session?.user.id ?? null;
  const [deleting, setDeleting] = useState(false);
  const { landscape, width } = useLayout();
  const narrow = width < 420;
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
  const visibleSkills = data
    ? data.skills.filter((s) => isSkillVisible(s.skill, bank.length, s.attempts))
    : [];
  const hasAnyProgress = !!data && (data.week.attempts > 0 || visibleSkills.some((s) => s.attempts > 0));

  const studyFocus = () => {
    if (!child || !data?.focus) return;
    selectChild(child);
    router.replace({ pathname: '/study', params: { focus: data.focus } });
  };

  const removeChild = (c: Child) =>
    confirmDestructive(
      `${c.name} profili silinsin mi?`,
      `${c.name} adına kaydedilen tüm çalışma verisi kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      'Profili sil',
      async () => {
        setDeleting(true);
        try {
          await deleteChild(c.id);
          const next = afterChildDeleted(children ?? [], c.id, active?.id ?? null);
          // Önce seçimi bırak: ilerleme senkronu durur, silinen profili önbelleğe geri yazamaz.
          if (next.clearActive) selectChild(null);
          await clearProfile(c.id);
          if (userId) await purgeChildFromOutbox(userId, c.id);
          if (next.noneLeft) return router.replace('/children');
          setChildren(next.remaining);
          setChildId(next.showId);
        } catch {
          // Silme düğmesi sayfanın altında; üstteki hata kartı görünmez → kapanmayan uyarı.
          notify('Profil silinemedi', 'İnternet bağlantınızı kontrol edip tekrar deneyin.');
        } finally {
          setDeleting(false);
        }
      },
    );

  const removeAccount = () =>
    confirmDestructive(
      'Hesabınız silinsin mi?',
      'Veli hesabınız, tüm çocuk profilleri ve çalışma verileri kalıcı olarak silinir. Bu işlem geri alınamaz.',
      'Hesabı sil',
      async () => {
        setDeleting(true);
        try {
          await deleteMyAccount();
        } catch {
          setDeleting(false);
          return notify('Hesap silinemedi', 'İnternet bağlantınızı kontrol edip tekrar deneyin.');
        }
        // Sunucuda her şey silindi; cihazda kalan önbellek ve bekleyen kuyruk da gitsin.
        // Önce seçimi bırak ki ilerleme senkronu silinen profili önbelleğe geri yazmasın.
        selectChild(null);
        await Promise.all((children ?? []).map((c) => clearProfile(c.id)));
        if (userId) await forgetOutbox(userId);
        await endLocalSession(); // oturum kapanınca kök düzen giriş ekranına götürür
        notify('Hesabınız silindi', 'Tüm verileriniz kalıcı olarak silindi.');
      },
    );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, narrow && styles.pageNarrow]}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <ScreenTitle
              title="Veli paneli"
              subtitle={child ? `${child.name} · ${child.grade}. sınıf ilerleme özeti` : 'Haftalık çalışma ve beceri özeti'}
              subtitleNumberOfLines={2}
            />
          </View>
          <View style={styles.closeWrap}>
            <Button title="Kapat" variant="ghost" onPress={() => router.back()} />
          </View>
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
                  accessibilityLabel={`${c.name}, ${c.grade}. sınıf`}
                  onPress={() => setChildId(c.id)}
                  style={({ pressed }) => [
                    styles.tab,
                    selected && styles.tabOn,
                    pressed && styles.tabPressed,
                  ]}
                >
                  <Text style={[styles.tabText, selected && styles.tabTextOn]} numberOfLines={1} ellipsizeMode="tail">
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {error ? (
          <Card style={styles.errorCard}>
            <View accessibilityRole="alert" style={styles.errorBody}>
              <Text style={styles.errorTitle}>Veriler yüklenemedi</Text>
              <Text style={styles.error}>{error}</Text>
            </View>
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
            <Text style={styles.cardTitle}>Henüz çocuk profili eklenmedi</Text>
            <Text style={styles.body}>
              Çocuğunuzun ilerlemesini burada takip edebilmeniz için önce çocuk seçim ekranından bir profil ekleyin.
            </Text>
          </Card>
        ) : null}

        {!error && (children === null || (childId && !data && children.length > 0)) ? (
          <LoadingState message="İlerleme raporu yükleniyor..." />
        ) : null}

        {data && child ? (
          <>
            <View style={styles.tiles}>
              <Tile value={String(data.week.attempts)} label="Soru (son 7 gün)" />
              <Tile value={data.week.accuracy === null ? '–' : `%${data.week.accuracy}`} label="Doğru oranı" />
              <Tile value={`${data.week.activeDays}/7`} label="Çalışılan gün" />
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
                ) : !hasAnyProgress ? (
                  <View style={styles.emptySuggestion}>
                    <Badge label="Henüz veri yok" tone="primary" />
                    <Text style={styles.body}>
                      {child.name} henüz çalışma yapmadı. Bir beceride en az 5 soru çözüldüğünde odaklanılacak alanı
                      burada önereceğiz.
                    </Text>
                  </View>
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

              {!hasAnyProgress ? (
                <View style={styles.emptySkills}>
                  <Text style={styles.body}>
                    {child.name} henüz soru çözmedi. İlk çalışma veya deneme tamamlandığında beceri bazlı doğru
                    oranları ve gidiş yönü burada görünecek.
                  </Text>
                  <View style={styles.emptySkillTags}>
                    {visibleSkills.map((s) => (
                      <Badge key={s.skill} label={s.label} tone="accent" />
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.skillList}>
                  {visibleSkills.map((s) => {
                    const isFocus = s.skill === data.focus;
                    const fillPct = s.accuracy ? Math.max(s.accuracy, 6) : 0;
                    const valueText =
                      s.accuracy === null
                        ? 'henüz çözülmedi'
                        : `yüzde ${s.accuracy}, ${s.attempts} soru`;
                    return (
                      <View key={s.skill} style={styles.skillRow}>
                        <View style={styles.skillHead}>
                          <View style={styles.skillNameWrap}>
                            <Text style={[styles.label, isFocus && styles.labelFocus]}>{s.label}</Text>
                            {isFocus ? <Badge label="odak alanı" tone="danger" /> : null}
                          </View>
                          <View style={styles.statWrap}>
                            <Text style={styles.stat}>
                              {s.accuracy === null ? 'Henüz çözülmedi' : `%${s.accuracy} · ${s.attempts} soru`}
                            </Text>
                            {s.trend ? (
                              <Text style={[styles.trend, { color: TREND_COLOR[s.trend] }]}>
                                {TREND_TEXT[s.trend]}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <View
                          accessible
                          accessibilityRole="progressbar"
                          accessibilityLabel={`${s.label}${isFocus ? ', odak alanı' : ''}`}
                          accessibilityValue={{
                            min: 0,
                            max: 100,
                            now: s.accuracy ?? 0,
                            text: valueText,
                          }}
                          style={[styles.track, isFocus && styles.trackFocus]}
                        >
                          {fillPct > 0 ? (
                            <View style={[styles.fill, { width: `${fillPct}%` }, isFocus && styles.fillFocus]} />
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              <Text style={styles.note}>
                Veriler {child.name} adına tüm cihazlarda verilen cevaplardan hesaplanır. Gidiş yönü son 7 günü önceki
                dönemle karşılaştırır. Yalnızca takma ad ve çalışma istatistikleri saklanır.
              </Text>
            </Card>
          </>
        ) : null}

        {children ? (
          <Card>
            <Text style={styles.cardTitle}>Hesap ve veriler</Text>
            <Text style={styles.body}>
              Silinen veriler geri getirilemez. Hesabı silmek tüm çocuk profillerini de siler.
            </Text>
            {child ? (
              <Button
                title={`${child.name} profilini sil`}
                variant="secondary"
                disabled={deleting}
                onPress={() => removeChild(child)}
              />
            ) : null}
            <Button title="Hesabımı sil" variant="ghost" disabled={deleting} onPress={removeAccount} />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View
      style={styles.tile}
      accessible
      accessibilityLabel={`${label}: ${value === '–' ? 'henüz veri yok' : value}`}
    >
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {value}
      </Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.md,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: S.sm,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  closeWrap: {
    flexShrink: 0,
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  tab: {
    minHeight: 48,
    maxWidth: 180,
    justifyContent: 'center',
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
  tabPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  tabText: {
    ...T.label,
    color: C.text,
  },
  tabTextOn: {
    color: C.primaryText,
  },
  errorCard: {
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  errorBody: {
    gap: S.xs,
  },
  errorTitle: {
    ...T.heading,
    color: C.danger,
  },
  tiles: {
    flexDirection: 'row',
    gap: S.sm,
  },
  tile: {
    flex: 1,
    minWidth: 0,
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
    flexBasis: 0,
    minWidth: 0,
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
  emptySuggestion: {
    gap: S.sm,
    alignItems: 'flex-start',
  },
  emptySkills: {
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: R.lg,
    padding: S.md,
    gap: S.sm,
  },
  emptySkillTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.xs,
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
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    ...T.label,
    flexShrink: 1,
  },
  labelFocus: {
    color: C.danger,
  },
  statWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.sm,
  },
  stat: {
    ...T.caption,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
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
