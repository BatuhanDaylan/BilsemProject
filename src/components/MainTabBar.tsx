import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type MainTab } from './HomeIcons';
import { C, R, S, SHADOW } from './theme';

export type MainTabBarProps = {
  active: MainTab;
  landscape?: boolean;
  onSelect: (tab: MainTab) => void;
};

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const TABS: readonly { key: MainTab; label: string }[] = [
  { key: 'home', label: 'Ana Sayfa' },
  { key: 'topics', label: 'Konular' },
  { key: 'exam', label: 'Deneme' },
  { key: 'profile', label: 'Profil' },
];

export function MainTabBar({ active, landscape = false, onSelect }: MainTabBarProps) {
  const insets = useSafeAreaInsets();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (alive) setReduceMotion(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (alive) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const bar = (
    <View
      style={[
        styles.bar,
        landscape
          ? styles.barLandscape
          : [styles.barPortrait, { paddingBottom: Math.max(insets.bottom, S.xs) }],
      ]}
    >
      {TABS.map(({ key, label }) => (
        <TabButton
          key={key}
          tab={key}
          label={label}
          isActive={active === key}
          reduceMotion={reduceMotion}
          onSelect={onSelect}
        />
      ))}
    </View>
  );

  if (landscape) {
    return (
      <View style={[styles.landscapeWrap, { paddingBottom: Math.max(insets.bottom, S.sm) }]}>
        {bar}
      </View>
    );
  }

  return bar;
}

function TabButton({
  tab,
  label,
  isActive,
  reduceMotion,
  onSelect,
}: {
  tab: MainTab;
  label: string;
  isActive: boolean;
  reduceMotion: boolean;
  onSelect: (tab: MainTab) => void;
}) {
  const [popScale] = useState(() => new Animated.Value(1));
  const [indicatorScale] = useState(() => new Animated.Value(isActive ? 1 : 0));
  const prevActiveRef = useRef(isActive);

  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = isActive;

    if (wasActive === isActive) {
      if (reduceMotion) {
        popScale.setValue(1);
        indicatorScale.setValue(isActive ? 1 : 0);
      }
      return;
    }

    if (isActive) {
      if (reduceMotion) {
        popScale.setValue(1);
        indicatorScale.setValue(1);
        return;
      }
      popScale.setValue(0.88);
      indicatorScale.setValue(0);
      const anim = Animated.parallel([
        Animated.spring(popScale, {
          toValue: 1,
          speed: 24,
          bounciness: 8,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(indicatorScale, {
          toValue: 1,
          speed: 22,
          bounciness: 5,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }

    popScale.setValue(1);
    if (reduceMotion) {
      indicatorScale.setValue(0);
      return;
    }
    const anim = Animated.timing(indicatorScale, {
      toValue: 0,
      duration: 120,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [isActive, indicatorScale, popScale, reduceMotion]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={label}
      onPress={() => onSelect(tab)}
      style={({ pressed }) => [styles.tab, pressed ? styles.tabPressed : null]}
    >
      <Animated.View
        style={[
          styles.indicator,
          { opacity: indicatorScale, transform: [{ scaleX: indicatorScale }] },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: popScale }] }}>
        <TabIcon tab={tab} active={isActive} size={23} />
      </Animated.View>
      <Text
        style={[styles.label, isActive ? styles.labelActive : null]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  landscapeWrap: {
    width: '100%',
    paddingHorizontal: S.lg,
    paddingTop: S.xs,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderColor: C.border,
    paddingHorizontal: S.sm,
    paddingTop: S.xs,
  },
  barPortrait: {
    width: '100%',
    borderTopLeftRadius: R.xl,
    borderTopRightRadius: R.xl,
    borderTopWidth: 2,
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  barLandscape: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    borderRadius: R.xl,
    borderWidth: 2,
    paddingBottom: S.xs,
    ...SHADOW.card,
  },
  tab: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 4,
    paddingBottom: 2,
  },
  tabPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  indicator: {
    width: 24,
    height: 3.5,
    borderRadius: R.pill,
    backgroundColor: C.primary,
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: C.muted,
    textAlign: 'center',
  },
  labelActive: {
    color: C.primary,
    fontWeight: '800',
  },
});
