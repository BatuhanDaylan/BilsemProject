import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { C, R, S, SHADOW, T } from './theme';
import { Button } from './ui';
import { useReduceMotion } from './useReduceMotion';

/**
 * Çocuk dostu onay kutusu. confirm = GÜVENLİ seçenek ("Devam et", mor ve üstte), cancel = yıkıcı seçenek ("Çık",
 * kırmızı kenarlı, altta): çocuk yanlışlıkla çıkmasın. Arka plana dokunmak ve Android geri tuşu güvenli seçeneği seçer.
 */
export function ConfirmDialog({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  icon?: string;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const reduceMotion = useReduceMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent
      onRequestClose={onConfirm}
    >
      <View style={styles.wrap}>
        {/* Arka plana dokunmak güvenli seçenek; ekran okuyucuya ayrı düğme olarak okunmaz (aynı düğme iki kez duyulmasın). */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onConfirm}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.backdrop} />
        </Pressable>
        <View style={styles.card} accessibilityViewIsModal>
          {icon ? (
            <Text style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
              {icon}
            </Text>
          ) : null}
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Button title={confirmLabel} onPress={onConfirm} />
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.cancel, pressed && styles.cancelPressed]}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.lg },
  backdrop: { flex: 1, backgroundColor: 'rgba(36, 31, 54, 0.55)' },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    gap: S.sm,
    alignItems: 'center',
    ...SHADOW.card,
  },
  icon: { fontSize: 48, lineHeight: 58 },
  title: { ...T.heading, textAlign: 'center' },
  message: { ...T.caption, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: S.sm, marginTop: S.sm },
  cancel: {
    minHeight: 48,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: S.lg,
    backgroundColor: C.card,
  },
  cancelPressed: { backgroundColor: C.dangerBg },
  cancelText: { color: C.danger, fontSize: 17, fontWeight: '700' },
});
