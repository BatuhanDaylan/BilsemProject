import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { C, R, S, SHADOW, T } from './theme';

/** Geri düğmeli başlık kartı (deneme girişi, Cevaplarım): Plus tarzı "‹ Başlık / alt yazı". */
export function BackHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack?: () => void }) {
  const back =
    onBack ??
    (() => {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    });
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Geri"
        onPress={back}
        hitSlop={6}
        style={({ pressed }) => [styles.btn, pressed ? styles.btnPressed : null]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
          <Path d="M15 5L8 12L15 19" stroke={C.text} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
      <View style={styles.titleWrap}>
        <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm + 2,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.sm,
    ...SHADOW.card,
  },
  btn: {
    width: 44,
    height: 44,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: { transform: [{ scale: 0.95 }], backgroundColor: C.primarySoft },
  titleWrap: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...T.heading, fontWeight: '800' },
  subtitle: { ...T.caption },
});
