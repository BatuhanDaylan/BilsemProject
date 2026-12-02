import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ParentGate } from '@/components/ParentGate';
import { TextField } from '@/components/TextField';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, LoadingState, ScreenTitle } from '@/components/ui';
import { clearParentVerification } from '@/core/parentGate';
import { addChild, listChildren, type Child } from '@/data/remote';
import { useSession } from '@/state/session';

/** "Kim çalışıyor?" — velinin çocukları; yeni çocuk ekleme (yalnızca takma ad + sınıf). */
export default function Children() {
  const { child: active, selectChild, signOut, session } = useSession();
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const [list, setList] = useState<Child[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(1);
  const [busy, setBusy] = useState(false);
  // Veli kapısından geçince yapılacak iş (veli paneli / çıkış); null → kapı kapalı.
  const [gated, setGated] = useState<(() => void) | null>(null);
  const behindGate = (action: () => void) => setGated(() => action);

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
    router.replace('/');
  };

  const hasChildren = !!list?.length;

  const add = async (childName: string, childGrade: number) => {
    setBusy(true);
    setError(null);
    try {
      choose(await addChild(childName, childGrade));
    } catch {
      setError('Profil eklenemedi. Ad 1-30 karakter olmalı; bağlantınızı kontrol edin.');
      setBusy(false);
    }
  };

  const submitAdd = () => {
    if (busy) return;
    if (!name.trim()) return setError('Lütfen çocuğunuzun adını veya takma adını yazın.');
    setError(null);
    const childName = name;
    const childGrade = grade;
    if (hasChildren) {
      behindGate(() => {
        void add(childName, childGrade);
      });
    } else {
      void add(childName, childGrade);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.page, narrow && styles.pageNarrow]}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenTitle
            title="Kim çalışıyor?"
            subtitle={
              hasChildren
                ? 'Kendi kartına dokun, hemen başlayalım.'
                : 'Başlamak için aşağıdan bir çocuk profili ekleyin.'
            }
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
            <View style={[styles.refreshBanner, narrow && styles.refreshBannerNarrow]}>
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={[styles.refreshBannerBody, !narrow && styles.refreshBannerBodyWide]}
              >
                <Text style={styles.refreshBannerTitle}>Liste güncellenemedi</Text>
                <Text style={styles.error}>{loadError}</Text>
              </View>
              <Button title="Tekrar dene" variant="ghost" onPress={retryLoad} />
            </View>
          ) : null}

          {list !== null ? (
            <View style={[styles.content, landscape && hasChildren && styles.contentLandscape]}>
              {hasChildren ? (
                <View style={[styles.kidsCol, landscape && styles.colHalf]}>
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
                            narrow && styles.kidNarrow,
                            isActive && styles.kidActive,
                            pressed && styles.kidPressed,
                          ]}
                        >
                          <View
                            style={[styles.avatarWrap, isActive && styles.avatarWrapActive]}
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
                </View>
              ) : null}

              <Card style={[styles.card, landscape && hasChildren && styles.colHalf]}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>
                    {hasChildren ? 'Başka bir çocuk ekleyin' : 'İlk çocuğunuzu ekleyin'}
                  </Text>
                  <Text style={styles.privacy}>
                    {hasChildren
                      ? 'Çocuğunuzun yalnızca takma adını ve sınıfını saklıyoruz.'
                      : 'Henüz kayıtlı çocuk profili yok. İlk profili ekledikten sonra hemen çalışmaya başlayabilirsiniz.'}
                  </Text>
                </View>

                <TextField
                  label="Adı veya takma adı"
                  value={name}
                  onChangeText={setName}
                  maxLength={30}
                  placeholder="Örn. Ela"
                  returnKeyType="done"
                  onSubmitEditing={submitAdd}
                />

                <View style={styles.gradeSection}>
                  <Text style={styles.label}>Sınıfı</Text>
                  <View style={styles.grades}>
                    {[1, 2, 3].map((g) => {
                      const selected = g === grade;
                      return (
                        <Pressable
                          key={g}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          onPress={() => setGrade(g)}
                          style={({ pressed }) => [
                            styles.grade,
                            selected && styles.gradeOn,
                            pressed && styles.gradePressed,
                          ]}
                        >
                          <Text style={[styles.gradeText, selected && styles.gradeTextOn]}>{g}. sınıf</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {error ? (
                  <View
                    style={styles.errorBox}
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                  >
                    <Text style={styles.error}>{error}</Text>
                  </View>
                ) : null}

                <Button
                  title={busy ? 'Ekleniyor...' : 'Ekle ve başla'}
                  disabled={busy}
                  onPress={busy ? () => {} : submitAdd}
                />
              </Card>
            </View>
          ) : null}

          <View style={styles.footer}>
            <Button
              title="Veli paneli"
              variant="secondary"
              onPress={() => behindGate(() => router.push('/parent'))}
            />
            <View style={styles.accountRow}>
              <Text style={styles.accountText} numberOfLines={1} ellipsizeMode="middle">
                Veli hesabı: {session?.user.email}
              </Text>
              <Button
                title="Çıkış yap"
                variant="ghost"
                onPress={() =>
                  behindGate(() => {
                    clearParentVerification();
                    signOut();
                  })
                }
              />
            </View>
          </View>
          {gated ? (
            <ParentGate
              onPass={() => {
                const action = gated;
                setGated(null);
                action();
              }}
              onCancel={() => setGated(null)}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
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
  contentLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  colHalf: {
    flex: 1,
    flexBasis: 0, // width: '100%' ile birlikte iki sütun taşmasın (cross-review)
    minWidth: 0,
  },
  kidsCol: {
    width: '100%',
    alignItems: 'center',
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
  card: {
    width: '100%',
    maxWidth: 480,
  },
  cardHead: {
    gap: S.xs,
  },
  cardTitle: {
    ...T.heading,
  },
  privacy: {
    ...T.caption,
  },
  gradeSection: {
    gap: S.xs,
  },
  label: {
    ...T.label,
  },
  grades: {
    flexDirection: 'row',
    gap: S.sm,
  },
  grade: {
    flex: 1,
    minHeight: 50,
    paddingVertical: 12,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeOn: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  gradePressed: {
    transform: [{ scale: 0.98 }],
  },
  gradeText: {
    ...T.label,
    color: C.text,
  },
  gradeTextOn: {
    color: C.primaryText,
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
  errorBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  error: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    gap: S.sm,
    width: '100%',
  },
  accountRow: {
    alignItems: 'center',
    gap: S.xs,
    maxWidth: '100%',
  },
  accountText: {
    ...T.caption,
    maxWidth: '100%',
    textAlign: 'center',
  },
  muted: {
    ...T.caption,
  },
});
