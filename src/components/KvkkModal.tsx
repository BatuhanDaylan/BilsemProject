import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { C, R, S, T } from '@/components/theme';
import { Button, Card } from '@/components/ui';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const SECTIONS = [
  {
    title: 'Hangi bilgileri saklıyoruz?',
    body: 'Yalnızca veli e-posta adresiniz ve çocuğunuzun takma adı, sınıf düzeyi ile çalışma/sınav ilerlemesi saklanır. Kimlik numarası, fotoğraf veya konum bilgisi istenmez.',
  },
  {
    title: 'Neden kullanıyoruz?',
    body: 'Çocuğunuzun zorlandığı soru türlerine göre çalışmayı uyarlamak ve farklı cihazlarda ilerlemeyi korumak için kullanılır.',
  },
  {
    title: 'Reklam ve paylaşım yok',
    body: 'Uygulamada reklam, sohbet veya üçüncü taraflarla reklam/pazarlama amaçlı veri paylaşımı yoktur.',
  },
  {
    title: 'Haklarınız ve kalıcı silme',
    body: '6698 sayılı KVKK kapsamındaki haklarınız doğrultusunda, Veli Panelinden dilediğiniz zaman çocuk profilini veya tüm hesabınızı ve verilerinizi kalıcı olarak silebilirsiniz.',
  },
] as const;

/** Veli dostu KVKK ve gizlilik özeti penceresi. */
export function KvkkModal({ visible, onClose }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Kapat"
          onPress={onClose}
        />

        <Card style={styles.card}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              KVKK ve Gizlilik
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kapat"
              hitSlop={6}
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
            >
              <CloseIcon />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.sections}
            bounces={false}
            alwaysBounceVertical={false}
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
          >
            {SECTIONS.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.sectionBody}>{section.body}</Text>
              </View>
            ))}
          </ScrollView>

          <Button title="Anladım" onPress={onClose} />
        </Card>
      </View>
    </Modal>
  );
}

function CloseIcon() {
  return (
    <Svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <Path
        d="M6 6l12 12M18 6L6 18"
        stroke={C.text}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 26, 51, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: S.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '82%',
    padding: S.lg,
    gap: S.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
  },
  title: {
    ...T.heading,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
    flex: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  closeBtnPressed: {
    backgroundColor: C.primarySoft,
    borderColor: C.primary,
  },
  scroll: {
    flexShrink: 1,
  },
  sections: {
    gap: S.sm,
    paddingBottom: 2,
  },
  section: {
    backgroundColor: C.surface,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    gap: 4,
  },
  sectionTitle: {
    ...T.label,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: C.text,
  },
  sectionBody: {
    ...T.caption,
    fontSize: 14,
    lineHeight: 20,
    color: C.muted,
  },
});
