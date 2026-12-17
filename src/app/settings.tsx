import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/BackHeader';
import { afterModalClose, ChildSwitchSheet } from '@/components/ChildSwitchSheet';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KvkkModal } from '@/components/KvkkModal';
import { ParentGate } from '@/components/ParentGate';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Card } from '@/components/ui';
import { maskEmail } from '@/core/profileStats';
import { useDeleteAccount } from '@/hooks/useDeleteAccount';
import { useSession } from '@/state/session';
import { useSoundSetting } from '@/state/sound';

/** Ayarlar sayfası: ses, çocuk değiştirme, veli hesabı ve KVKK bilgileri. */
export default function Settings() {
  const { child, session, signOut } = useSession();
  const { width } = useLayout();
  const narrow = width < 420;
  const sound = useSoundSetting(child?.id, child?.grade);

  // Veli kapısından geçince yapılacak iş; `remember` yalnız veli paneli için (5 dk onay başka işte başlamasın).
  const [gated, setGated] = useState<{ action: () => void; remember: boolean } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [kvkkOpen, setKvkkOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { deleting, removeAccount } = useDeleteAccount();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (!child) return null;

  const behindGate = (action: () => void, remember = false) => setGated({ action, remember });
  // Çocuk da bu sayfayı kapısız açabilir: e-posta tam gösterilmez.
  const email = session?.user.email ? maskEmail(session.user.email) : null;
  const childName = child.name.trim() || 'Öğrenci';

  const handleBack = () => {
    if (deleting) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      if (mountedRef.current) {
        setSigningOut(false);
        setSignOutConfirmOpen(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <BackHeader title="Ayarlar" subtitle="Ses, çocuk ve hesap" onBack={handleBack} />

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              SES
            </Text>
            <Card style={styles.sectionCard}>
              {/* Satırın tamamı dokunulabilir; ekran okuyucu tek "anahtar" öğesi duyar. */}
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Sesli okuma, sorular sesli okunur"
                accessibilityState={{ checked: sound.on, disabled: !sound.loaded || deleting }}
                disabled={!sound.loaded || deleting}
                onPress={() => sound.setOn(!sound.on)}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconPrimary]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>🔊</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Sesli okuma</Text>
                  <Text style={styles.rowSub}>Sorular sesli okunur</Text>
                </View>
                <Switch
                  value={sound.on}
                  disabled={!sound.loaded || deleting}
                  onValueChange={sound.setOn}
                  trackColor={{ false: C.muted, true: C.primary }}
                  ios_backgroundColor={C.muted}
                  thumbColor={C.card}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                />
              </Pressable>
            </Card>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              ÇOCUK
            </Text>
            <Card style={styles.sectionCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Çocuk değiştir, ${childName}, ${child.grade}. sınıf, veli onayı gerekir`}
                accessibilityState={{ disabled: deleting }}
                disabled={deleting}
                onPress={() => behindGate(() => afterModalClose(() => setSheetOpen(true)))}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconAccent]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>🧒</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Çocuk değiştir</Text>
                  <Text style={styles.rowSub} numberOfLines={1} ellipsizeMode="tail">
                    {childName} · {child.grade}. sınıf
                  </Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>
            </Card>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              HESAP
            </Text>
            <Card style={styles.sectionCard}>
              {email ? (
                <>
                  <View
                    style={styles.row}
                    accessible
                    accessibilityLabel={`${email}, Veli hesabı`}
                  >
                    <View
                      style={[styles.iconBox, styles.iconSurface]}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      <Text style={styles.iconEmoji}>✉️</Text>
                    </View>
                    <View style={styles.rowText}>
                      <Text style={styles.rowTitle} numberOfLines={1} ellipsizeMode="middle">
                        {email}
                      </Text>
                      <Text style={styles.rowSub}>Veli hesabı</Text>
                    </View>
                  </View>
                  <View style={styles.divider} />
                </>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gelişim raporu, Haftalık çalışma ve beceri analizi, veli onayı gerekir"
                accessibilityState={{ disabled: deleting }}
                disabled={deleting}
                onPress={() => behindGate(() => router.push('/parent'), true)}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconWarm]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>📊</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Gelişim raporu</Text>
                  <Text style={styles.rowSub}>Haftalık çalışma ve beceri analizi</Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Şifre değiştir, Veli hesabının şifresi, veli onayı gerekir"
                accessibilityState={{ disabled: deleting }}
                disabled={deleting}
                onPress={() => behindGate(() => router.push('/password'))}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconPrimary]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>🔑</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Şifre değiştir</Text>
                  <Text style={styles.rowSub}>Veli hesabının şifresi</Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Çıkış yap, Bu cihazdan çıkış yapılır, veli onayı gerekir"
                accessibilityState={{ disabled: signingOut || deleting }}
                disabled={signingOut || deleting}
                onPress={() => behindGate(() => afterModalClose(() => setSignOutConfirmOpen(true)))}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconDanger]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>🚪</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, styles.dangerTitle]}>Çıkış yap</Text>
                  <Text style={styles.rowSub}>Bu cihazdan çıkış yapılır</Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hesabı ve verileri sil, Tüm profiller kalıcı olarak silinir, veli onayı gerekir"
                accessibilityState={{ disabled: deleting || signingOut }}
                disabled={deleting || signingOut}
                onPress={() => behindGate(() => afterModalClose(removeAccount))}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconDanger]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>🗑️</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, styles.dangerTitle]}>
                    {deleting ? 'Hesap siliniyor...' : 'Hesabı ve verileri sil'}
                  </Text>
                  <Text style={styles.rowSub}>Tüm profiller kalıcı olarak silinir</Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.lockIcon}>🔒</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>
            </Card>
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              BİLGİ
            </Text>
            <Card style={styles.sectionCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="KVKK ve Gizlilik"
                accessibilityState={{ disabled: deleting }}
                disabled={deleting}
                onPress={() => setKvkkOpen(true)}
                style={({ pressed }) => [
                  styles.row,
                  deleting ? styles.rowDisabled : null,
                  pressed ? styles.rowPressed : null,
                ]}
              >
                <View
                  style={[styles.iconBox, styles.iconSuccess]}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.iconEmoji}>📄</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>KVKK ve Gizlilik</Text>
                  <Text style={styles.rowSub}>Hangi verileri saklıyoruz?</Text>
                </View>
                <View
                  style={styles.rowRight}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>
            </Card>
          </View>
        </View>
      </ScrollView>

      <ChildSwitchSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />

      <KvkkModal visible={kvkkOpen} onClose={() => setKvkkOpen(false)} />

      <ConfirmDialog
        visible={signOutConfirmOpen}
        icon="🚪"
        title="Çıkış yapılsın mı?"
        message="Tekrar girmek için e-posta ve şifre gerekir."
        confirmLabel="Vazgeç"
        cancelLabel={signingOut ? 'Çıkış yapılıyor...' : 'Çıkış yap'}
        onConfirm={() => {
          if (!signingOut) setSignOutConfirmOpen(false);
        }}
        onCancel={() => {
          void handleSignOut();
        }}
      />

      {gated ? (
        <ParentGate
          remember={gated.remember}
          onPass={() => {
            const { action } = gated;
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
  safe: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    padding: S.lg,
    paddingBottom: S.xl,
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  container: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: S.md,
  },
  section: {
    gap: S.xs,
  },
  sectionLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: C.muted,
    paddingHorizontal: S.xs,
    marginTop: S.xs,
  },
  sectionCard: {
    padding: S.sm,
    paddingHorizontal: S.md,
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm + 2,
    minHeight: 60,
    paddingVertical: S.sm,
  },
  rowPressed: {
    opacity: 0.72,
  },
  rowDisabled: {
    opacity: 0.6,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: R.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconPrimary: { backgroundColor: C.primarySoft },
  iconAccent: { backgroundColor: C.accentSoft },
  iconSurface: { backgroundColor: C.surface },
  iconWarm: { backgroundColor: C.warmSoft },
  iconDanger: { backgroundColor: C.dangerBg },
  iconSuccess: { backgroundColor: C.successBg },
  iconEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    ...T.label,
  },
  dangerTitle: {
    color: C.danger,
  },
  rowSub: {
    ...T.caption,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
    flexShrink: 0,
  },
  lockIcon: {
    fontSize: 15,
    lineHeight: 20,
  },
  chevron: {
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '700',
    color: C.muted,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
  },
});
