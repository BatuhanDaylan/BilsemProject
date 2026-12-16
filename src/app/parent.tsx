import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChangePasswordCard } from '@/components/ChangePasswordCard';
import { DailyBars } from '@/components/DailyBars';
import { confirmDestructive, notify } from '@/components/dialogs';
import { ParentGate } from '@/components/ParentGate';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, LoadingState, ScreenTitle, SkillBars } from '@/components/ui';
import { isSkillVisible } from '@/core/bank';
import type { Profile } from '@/core/adaptive';
import { afterChildDeleted } from '@/core/deletion';
import { clearParentVerification, isParentVerified } from '@/core/parentGate';
import { buildReport, type RawReport, type Trend } from '@/core/report';
import { clearAllProfiles, clearProfile } from '@/core/storage';
import { SKILL_LABELS } from '@/core/types';
import { forgetOutbox, purgeChildFromOutbox } from '@/data/outbox';
import { deleteChild, deleteMyAccount, endLocalSession, fetchProfile, fetchReport, fetchVariantStats, listChildren, type Child } from '@/data/remote';
import { weakVariants, type VariantStats } from '@/core/variantStats';
import { variantLabel } from '@/core/variants';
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
  const { child: active, selectChild, clearPendingChild, session } = useSession();
  const userId = session?.user.id ?? null;
  const [deleting, setDeleting] = useState(false);
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const bank = useBank();
  const [children, setChildren] = useState<Child[] | null>(null);
  const [childId, setChildId] = useState<string | null>(active?.id ?? null);
  // Ham veri saklanır; rapor render'da kurulur → banka sonradan yüklenince odak da güncellenir.
  const [report, setReport] = useState<{ id: string; raw: RawReport; profile: Profile; variants: VariantStats } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [verified, setVerified] = useState(() => isParentVerified(Date.now()));

  const leave = () => {
    if (deleting) return;
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/children');
    }
  };

  useEffect(() => {
    if (!verified) return;
    let cancelled = false;
    listChildren()
      .then((list) => {
        if (cancelled) return;
        setChildren(list);
        setChildId((cur) => (cur && list.some((c) => c.id === cur) ? cur : (list[0]?.id ?? null)));
      })
      .catch(() => {
        if (!cancelled) setError('Çocuk profilleri yüklenemedi. İnternet bağlantınızı kontrol edin.');
      });
    return () => {
      cancelled = true;
    };
  }, [reload, verified]);

  useEffect(() => {
    if (!verified || !childId) return;
    let cancelled = false;
    // Beceri puanları (skill_stats) odak önerisi için: ana ekranla aynı kural (weakestSkill).
    // Tip istatistiği ek bilgi: alınamazsa rapor yine gösterilir.
    Promise.all([fetchReport(childId), fetchProfile(childId), fetchVariantStats(childId).catch(() => ({}))])
      .then(([raw, profile, variants]) => !cancelled && setReport({ id: childId, raw, profile, variants }))
      .catch(() => !cancelled && setError('Rapor yüklenemedi. İnternet bağlantınızı kontrol edin.'));
    return () => {
      cancelled = true;
    };
  }, [childId, reload, verified]);

  if (!verified) {
    return (
      <SafeAreaView style={styles.safe}>
        <ParentGate onPass={() => setVerified(true)} onCancel={leave} />
      </SafeAreaView>
    );
  }

  const child = children?.find((c) => c.id === childId) ?? null;
  // eski çocuğun raporu bir an görünmesin
  const activeReport = report?.id === childId ? report : null;
  const data = activeReport ? buildReport(activeReport.raw, activeReport.profile, bank.length) : null;
  const visibleSkills =
    data && activeReport
      ? data.skills.filter((s) =>
          isSkillVisible(s.skill, bank.length, Math.max(s.attempts, activeReport.profile[s.skill].attempts)),
        )
      : [];
  // Alt başlık içinde zorlandığı soru tipleri (en zayıf 3): pekiştirme önerisini somutlaştırır.
  const weakTypes = activeReport ? weakVariants(activeReport.variants).slice(0, 3) : [];
  const hasAnyProgress =
    !!data &&
    !!activeReport &&
    (data.week.attempts > 0 ||
      visibleSkills.some((s) => s.attempts > 0 || activeReport.profile[s.skill].attempts > 0));
  const trendBySkill = data ? Object.fromEntries(data.skills.map((s) => [s.skill, s.trend])) : null;

  const studyFocus = () => {
    if (deleting || !child || !data?.focus) return;
    selectChild(child);
    router.replace({ pathname: '/study', params: { focus: data.focus } });
  };

  const removeChild = (c: Child) => {
    if (deleting) return;
    confirmDestructive(
      `${c.name} profili silinsin mi?`,
      `${c.name} adına kaydedilen tüm çalışma verisi kalıcı olarak silinir. Bu işlem geri alınamaz.`,
      'Profili sil',
      async () => {
        setDeleting(true);
        try {
          await deleteChild(c.id);
          const next = afterChildDeleted(children ?? [], c.id, active?.id ?? null);
          // Son çocuk silindiyse bayat bekletilen çocuk kalmasın (bootstrap geri oluşturmasın) ve seçim kalksın.
          if (next.noneLeft) await clearPendingChild().catch(() => {});
          // Önce seçimi bırak: ilerleme senkronu durur, silinen profili önbelleğe geri yazamaz.
          if (next.clearActive || (next.noneLeft && active)) selectChild(null);
          await clearProfile(c.id);
          if (userId) await purgeChildFromOutbox(userId, c.id);
          if (next.noneLeft) {
            if (router.canDismiss()) router.dismissAll();
            router.replace('/child-setup');
            return;
          }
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
  };

  const removeAccount = () => {
    if (deleting) return;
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
        // Sunucuda her şey silindi; cihazda kalan önbellek, bekletilen çocuk ve kuyruk da gitsin.
        // Önce bekletilen çocuğu ve seçimi bırak ki ilerleme senkronu/bootstrap eski veriyi geri yazmasın.
        await clearPendingChild().catch(() => {});
        clearParentVerification();
        selectChild(null);
        await clearAllProfiles();
        if (userId) await forgetOutbox(userId);
        await endLocalSession(); // oturum kapanınca kök düzen giriş ekranına götürür
        notify('Hesabınız silindi', 'Tüm verileriniz kalıcı olarak silindi.');
      },
    );
  };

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
            <Button title="Kapat" variant="ghost" disabled={deleting} onPress={leave} />
          </View>
        </View>

        {children && children.length > 1 ? (
          <View style={styles.tabs}>
            {children.map((c) => {
              const selected = c.id === childId;
              return (
                <Pressable
                  key={c.id}
                  disabled={deleting}
                  accessibilityRole="tab"
                  accessibilityState={{ selected, disabled: deleting }}
                  accessibilityLabel={`${c.name}, ${c.grade}. sınıf`}
                  onPress={() => {
                    if (!deleting) setChildId(c.id);
                  }}
                  style={({ pressed }) => [
                    styles.tab,
                    selected && styles.tabOn,
                    deleting && styles.tabDisabled,
                    pressed && !deleting && styles.tabPressed,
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
              disabled={deleting}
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

        {data && activeReport && child ? (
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
                <Text style={styles.cardTitle}>Öneri</Text>
                {data.focus ? (
                  <>
                    <View style={styles.focusBadgeWrap}>
                      <Badge label={SKILL_LABELS[data.focus]} tone="danger" />
                    </View>
                    <Text style={styles.body}>
                      {child.name} şu sıralar en çok{' '}
                      <Text style={styles.bold}>{SKILL_LABELS[data.focus]}</Text> sorularında zorlanıyor. Kısa ve
                      düzenli tekrarlar bu alanda belirgin ilerleme sağlar.
                    </Text>
                    {weakTypes.length ? (
                      <Text style={styles.body}>
                        Zorlandığı soru tipleri:{' '}
                        {weakTypes.map((w) => `${variantLabel(w.skill, w.variant)} (${SKILL_LABELS[w.skill]})`).join(', ')}. Çalışmada bu tipler
                        daha sık gelir.
                      </Text>
                    ) : null}
                    <Button title={`${SKILL_LABELS[data.focus]} çalıştır`} disabled={deleting} onPress={studyFocus} />
                  </>
                ) : !hasAnyProgress ? (
                  <View style={styles.emptySuggestion}>
                    <Badge label="Henüz veri yok" tone="primary" />
                    <Text style={styles.body}>
                      {child.name} henüz çalışma yapmadı. En az iki beceride 3&apos;er soru çözüldüğünde odaklanılacak
                      alanı burada önereceğiz.
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.body}>
                    Öneri oluşturabilmemiz için çalışılabilir en az iki beceride 3&apos;er cevap gerekiyor. {child.name} çalıştıkça
                    odaklanılacak alanı burada göstereceğiz.
                  </Text>
                )}
              </Card>
            </View>

            <Card>
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle}>Beceriler (tüm zamanlar)</Text>
                <Text style={styles.muted}>Beceri düzeyi ve son 7 günlük gidiş yönü</Text>
              </View>

              {!hasAnyProgress ? (
                <View style={styles.emptySkills}>
                  <Text style={styles.body}>
                    {child.name} henüz soru çözmedi. İlk çalışma veya deneme tamamlandığında beceri düzeyleri ve gidiş yönü
                    burada görünecek.
                  </Text>
                  <View style={styles.emptySkillTags}>
                    {visibleSkills.map((s) => (
                      <Badge key={s.skill} label={s.label} tone="accent" />
                    ))}
                  </View>
                </View>
              ) : (
                <SkillBars
                  profile={activeReport.profile}
                  highlight={data.focus}
                  highlightLabel="odak alanı"
                  renderStatExtra={(skill) => {
                    const trend = trendBySkill?.[skill];
                    return trend ? (
                      <Text style={[styles.trend, { color: TREND_COLOR[trend] }]}>{TREND_TEXT[trend]}</Text>
                    ) : null;
                  }}
                />
              )}

              <Text style={styles.note}>
                Veriler {child.name} adına tüm cihazlarda verilen cevaplardan hesaplanır. Çubuklar zorluk ağırlıklı
                beceri düzeyini gösterir; gidiş yönü son 7 günü önceki dönemle karşılaştırır. Yalnızca takma ad ve
                çalışma istatistikleri saklanır.
              </Text>
            </Card>
          </>
        ) : null}

        {session?.user.email ? <ChangePasswordCard email={session.user.email} disabled={deleting} /> : null}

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
  tabDisabled: {
    opacity: 0.6,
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
  trend: {
    ...T.caption,
    fontWeight: '700',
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
