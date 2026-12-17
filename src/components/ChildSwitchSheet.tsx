import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { grantChildAdd } from '@/core/parentGate';
import { listChildren, type Child } from '@/data/remote';
import { useSession } from '@/state/session';

import { C, R, S, SHADOW, T, useLayout } from './theme';
import { Button } from './ui';
import { useReduceMotion } from './useReduceMotion';

const SHEET_START_Y = 480;

/**
 * iOS bir Modal kapanırken yenisini açamaz (ör. veli kapısı → bu pencere); kapanış geçişi bitince aç.
 * Diğer platformlarda hemen çalışır.
 */
export function afterModalClose(fn: () => void) {
  if (Platform.OS === 'ios') setTimeout(fn, 350);
  else fn();
}

/** Alttan kayan çocuk seçme penceresi: kayıtlı çocuklar arasında hızlı geçiş + yeni çocuk ekleme. */
export function ChildSwitchSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { child: active, selectChild } = useSession();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { landscape } = useLayout();
  const [list, setList] = useState<Child[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  // Karartma Modal'ın 'fade' geçişiyle yerinde belirir; yalnızca panel alttan kayar (bütün pencere kaymasın).
  const [sheetY] = useState(() => new Animated.Value(SHEET_START_Y));

  useEffect(() => {
    if (!visible) {
      // Sonraki açılışın ilk karesi yerinde çizilip zıplamasın.
      sheetY.setValue(SHEET_START_Y);
      return;
    }
    if (reduceMotion) {
      sheetY.setValue(0);
      return;
    }
    sheetY.setValue(SHEET_START_Y);
    const anim = Animated.timing(sheetY, {
      toValue: 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
  }, [visible, reduceMotion, sheetY]);

  useEffect(() => {
    if (!visible) return;
    void reload;
    let cancelled = false;
    listChildren()
      .then((rows) => {
        if (cancelled) return;
        setList(rows);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, reload]);

  const retry = () => {
    setLoadError(false);
    setReload((n) => n + 1);
  };

  // Önceki açılışın hata kutusu sonraki açılışta istek sürerken görünmesin.
  const close = () => {
    setLoadError(false);
    onClose();
  };

  const handleSelect = (c: Child) => {
    if (c.id !== active?.id) {
      selectChild(c);
    }
    close();
  };

  const handleAddChild = () => {
    grantChildAdd(Date.now());
    close();
    router.push('/child-add');
  };

  const loading = list === null && !loadError;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={styles.wrap}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Kapat"
          onPress={close}
        >
          <View style={styles.backdrop} />
        </Pressable>

        <Animated.View
          style={[
            styles.sheet,
            // Kısa yatay ekranda %70 listeye bir satır bırakıyordu.
            landscape ? styles.sheetLandscape : null,
            { paddingBottom: Math.max(insets.bottom, S.md) + S.sm, transform: [{ translateY: sheetY }] },
          ]}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
        >
          <View style={styles.handle} accessibilityElementsHidden importantForAccessibility="no" />
          <Text accessibilityRole="header" style={styles.title}>
            Kim çalışacak?
          </Text>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.listContent}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View
                style={styles.stateBox}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Çocuklar yükleniyor"
              >
                <ActivityIndicator size="small" color={C.primary} />
                <Text style={styles.stateText}>Yükleniyor...</Text>
              </View>
            ) : null}

            {loadError ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>Çocuklar yüklenemedi.</Text>
                <Button title="Tekrar dene" variant="secondary" onPress={retry} />
              </View>
            ) : null}

            {list !== null && list.length === 0 && !loadError ? (
              <Text style={styles.stateText}>Henüz çocuk profili yok.</Text>
            ) : null}

            {list !== null
              ? list.map((c) => {
                  const selected = c.id === active?.id;
                  const displayName = c.name.trim() || 'Öğrenci';
                  const initial = Array.from(displayName)[0]?.toLocaleUpperCase('tr-TR') ?? '?';
                  return (
                    <Pressable
                      key={c.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${displayName}, ${c.grade}. sınıf${selected ? ', seçili' : ''}`}
                      onPress={() => handleSelect(c)}
                      style={({ pressed }) => [
                        styles.row,
                        selected ? styles.rowSelected : null,
                        pressed ? styles.rowPressed : null,
                      ]}
                    >
                      <View
                        style={[styles.avatar, selected ? styles.avatarSelected : null]}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                      >
                        <Text style={styles.avatarText}>{initial}</Text>
                      </View>
                      <View style={styles.rowBody}>
                        <Text style={styles.rowName} numberOfLines={1} ellipsizeMode="tail">
                          {displayName}
                        </Text>
                        <Text style={styles.rowGrade}>{c.grade}. sınıf</Text>
                      </View>
                      {selected ? (
                        <Text
                          style={styles.check}
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          ✓
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })
              : null}
          </ScrollView>

          <Button title="＋ Yeni çocuk ekle" variant="secondary" onPress={handleAddChild} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 26, 51, 0.45)',
  },
  sheet: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '70%',
    alignSelf: 'center',
    backgroundColor: C.card,
    borderTopLeftRadius: R.xl,
    borderTopRightRadius: R.xl,
    paddingTop: S.sm,
    paddingHorizontal: S.lg,
    gap: S.md,
    ...SHADOW.card,
  },
  sheetLandscape: {
    maxHeight: '92%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: R.pill,
    backgroundColor: C.borderStrong,
    alignSelf: 'center',
    marginBottom: 2,
  },
  title: {
    ...T.heading,
    fontWeight: '800',
    textAlign: 'center',
  },
  scroll: {
    flexShrink: 1,
  },
  listContent: {
    gap: S.sm,
    paddingBottom: 2,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: S.lg,
    gap: S.xs,
  },
  stateText: {
    ...T.caption,
  },
  errorBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.lg,
    padding: S.md,
    gap: S.sm,
    alignItems: 'center',
  },
  errorText: {
    ...T.label,
    color: C.danger,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    minHeight: 60,
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  rowSelected: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  rowPressed: {
    opacity: 0.85,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: R.pill,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarSelected: {
    backgroundColor: C.primary,
  },
  avatarText: {
    color: C.primaryText,
    fontSize: 18,
    fontWeight: '800',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowName: {
    ...T.label,
    fontSize: 17,
  },
  rowGrade: {
    ...T.caption,
  },
  check: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    color: C.primary,
    flexShrink: 0,
  },
});
