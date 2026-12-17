import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentGate } from '@/components/ParentGate';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, LoadingState, ScreenTitle } from '@/components/ui';
import { grantChildAdd } from '@/core/parentGate';
import { listChildren, type Child } from '@/data/remote';
import { useSession } from '@/state/session';

/** "Kim çalışıyor?" — velinin çocukları; yeni çocuk ekleme ekranına geçiş. */
export default function Children() {
  const { child: active, selectChild, signOut } = useSession();
  const { width } = useLayout();
  const narrow = width < 420;
  const [list, setList] = useState<Child[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  // Veli kapısından geçince yapılacak iş (çocuk ekleme / çıkış); null → kapı kapalı.
  const [gated, setGated] = useState<(() => void) | null>(null);
  const behindGate = (action: () => void) => setGated(() => action);
  const activeRef = useRef(active);
  const selectChildRef = useRef(selectChild);

  useEffect(() => {
    activeRef.current = active;
    selectChildRef.current = selectChild;
  }, [active, selectChild]);

  const retryLoad = () => {
    setLoadError(null);
    setReload((n) => n + 1);
  };

  // Ekran her öne geldiğinde yeniden çek: veli panelinde silinen profil geri dönülünce listede kalmasın
  // (kalırsa çocuk onu seçip çalışır, cevaplar sunucuda reddedilip kaybolur).
  useFocusEffect(
    useCallback(() => {
      void reload;
      let cancelled = false;
      listChildren()
        .then((rows) => {
          if (cancelled) return;
          // Sunucuda çocuk kalmadıysa bayat seçimi bırak ki `guard={!hasChild}` `/child-setup` ekranını açsın.
          if (rows.length === 0 && activeRef.current) selectChildRef.current(null);
          setList(rows);
          setLoadError(null);
        })
        .catch(() => {
          if (!cancelled) {
            setLoadError('Çocuk profilleri yüklenemedi. İnternet bağlantınızı kontrol edin.');
          }
        });
      return () => {
        cancelled = true;
      };
    }, [reload]),
  );

  const choose = (c: Child) => {
    selectChild(c);
    router.dismissTo('/');
  };

  if (list !== null && list.length === 0) {
    if (active) {
      return (
        <SafeAreaView style={styles.safe}>
          <LoadingState message="Yönlendiriliyor..." />
        </SafeAreaView>
      );
    }
    return <Redirect href="/child-setup" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}>
        <ScreenTitle
          title="Kim çalışıyor?"
          subtitle="Kendi kartına dokun, hemen başlayalım."
          align="center"
        />

        {list === null && !loadError ? (
          <LoadingState message="Çocuk profilleri yükleniyor..." />
        ) : null}

        {list === null && loadError ? (
          <Card style={styles.errorCard}>
            <View accessibilityRole="alert" style={styles.errorCardBody}>
              <Text style={styles.errorCardTitle}>Profiller yüklenemedi</Text>
              <Text style={styles.error}>{loadError}</Text>
            </View>
            <Button title="Tekrar dene" variant="secondary" onPress={retryLoad} />
          </Card>
        ) : null}

        {list !== null && loadError ? (
          <View style={[styles.refreshBanner, narrow ? styles.refreshBannerNarrow : null]}>
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={[styles.refreshBannerBody, !narrow ? styles.refreshBannerBodyWide : null]}
            >
              <Text style={styles.refreshBannerTitle}>Liste güncellenemedi</Text>
              <Text style={styles.error}>{loadError}</Text>
            </View>
            <Button title="Tekrar dene" variant="ghost" onPress={retryLoad} />
          </View>
        ) : null}

        {list !== null ? (
          <View style={styles.content}>
            <View style={styles.grid}>
              {list.map((c) => {
                const isActive = c.id === active?.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`${c.name}, ${c.grade}. sınıf${isActive ? ', seçili' : ''}`}
                    onPress={() => choose(c)}
                    style={({ pressed }) => [
                      styles.kid,
                      narrow ? styles.kidNarrow : null,
                      isActive ? styles.kidActive : null,
                      pressed ? styles.kidPressed : null,
                    ]}
                  >
                    <View
                      style={[styles.avatarWrap, isActive ? styles.avatarWrapActive : null]}
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                    >
                      <Text style={styles.avatar}>
                        {c.name.trim().charAt(0).toLocaleUpperCase('tr-TR')}
                      </Text>
                    </View>
                    <Text style={styles.kidName} numberOfLines={1} ellipsizeMode="tail">
                      {c.name}
                    </Text>
                    <Text style={styles.muted}>{c.grade}. sınıf</Text>
                    {isActive ? <Badge label="Seçili" tone="primary" /> : null}
                  </Pressable>
                );
              })}
            </View>

            <Button
              title="＋ Çocuk ekle"
              variant="secondary"
              onPress={() =>
                behindGate(() => {
                  grantChildAdd(Date.now());
                  router.push('/child-add');
                })
              }
            />
          </View>
        ) : null}

        <View style={styles.footer}>
          <Button
            title="Çıkış yap"
            variant="ghost"
            onPress={() =>
              behindGate(() => {
                void signOut();
              })
            }
          />
        </View>
      </ScrollView>

      {gated ? (
        <ParentGate
          remember={false}
          onPass={() => {
            const action = gated;
            setGated(null);
            action();
          }}
          onCancel={() => setGated(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.lg,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: S.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.md,
    justifyContent: 'center',
    width: '100%',
  },
  kid: {
    width: 148,
    minHeight: 168,
    alignItems: 'center',
    justifyContent: 'center',
    gap: S.xs,
    paddingVertical: S.md,
    paddingHorizontal: S.sm,
    backgroundColor: C.card,
    borderRadius: R.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: C.border,
    ...SHADOW.card,
  },
  kidNarrow: {
    width: '47%',
  },
  kidActive: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  kidPressed: {
    transform: [{ scale: 0.97 }],
    borderBottomWidth: 3,
  },
  avatarWrap: {
    width: 64,
    height: 64,
    borderRadius: R.pill,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapActive: {
    backgroundColor: C.primary,
  },
  avatar: {
    color: C.primaryText,
    fontSize: 28,
    fontWeight: '800',
  },
  kidName: {
    ...T.heading,
    textAlign: 'center',
    maxWidth: '100%',
  },
  errorCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  errorCardBody: {
    gap: S.xs,
  },
  errorCardTitle: {
    ...T.heading,
    color: C.danger,
  },
  refreshBanner: {
    width: '100%',
    maxWidth: 640,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.lg,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  refreshBannerNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  refreshBannerBody: {
    gap: 2,
  },
  refreshBannerBodyWide: {
    flex: 1,
    minWidth: 0,
  },
  refreshBannerTitle: {
    ...T.label,
    color: C.danger,
  },
  error: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    width: '100%',
  },
  muted: {
    ...T.caption,
  },
});
