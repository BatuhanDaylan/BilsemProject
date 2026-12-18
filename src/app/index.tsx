import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AppState,
  Animated,
  BackHandler,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdventurePath } from '@/components/AdventurePath';
import { afterModalClose, ChildSwitchSheet } from '@/components/ChildSwitchSheet';
import { ExamTab } from '@/components/ExamTab';
import type { MainTab } from '@/components/HomeIcons';
import { HomeTopBar } from '@/components/HomeTopBar';
import { MainTabBar } from '@/components/MainTabBar';
import { MissionCard } from '@/components/MissionCard';
import { ParentGate } from '@/components/ParentGate';
import { ProfileTab } from '@/components/ProfileTab';
import { C, S, T, useLayout } from '@/components/theme';
import { TopicsTab } from '@/components/TopicsTab';
import { Badge, Button, Card, LoadingState, ScreenTitle } from '@/components/ui';
import { useReduceMotion } from '@/components/useReduceMotion';
import { istanbulDayKey } from '@/core/dailyGoal';
import { currentDayStreak } from '@/core/dayStreak';
import { homeGateDecision, retryPendingMessage } from '@/core/homeGate';
import { buildHomeSummary } from '@/core/homeSummary';
import { totalStars } from '@/core/profileStats';
import { useBank } from '@/state/bank';
import { useProgress } from '@/state/progress';
import { useSession } from '@/state/session';

const TAB_ORDER: readonly MainTab[] = ['home', 'topics', 'exam', 'profile'];
const USE_NATIVE_DRIVER = Platform.OS !== 'web';
type GateTarget = '/parent' | 'sheet';

export default function Home() {
  const { profile, dailyReady, ready, streak, topicStars, examBest, adventure, missionCounts } = useProgress();
  const { child, bootstrap, retryBootstrap, signOut } = useSession();
  const bank = useBank();
  const { landscape, width } = useLayout();
  const reduceMotion = useReduceMotion();
  const [signingOut, setSigningOut] = useState(false);
  const [gateTarget, setGateTarget] = useState<GateTarget | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [now, setNow] = useState(() => new Date());
  const [tabOpacity] = useState(() => new Animated.Value(1));
  const [tabShiftX] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const reduceMotionRef = useRef(reduceMotion);
  const tabAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const focusRafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const narrow = width < 420;
  const tiny = width < 380;

  const decision = homeGateDecision(child !== null, bootstrap);
  const shellVisible = decision.kind === 'home' && child !== null && ready;

  // Uygulama arka plandan dönünce günü tazele: gece açık kalan ana sayfa sabah dünkü sayacı göstermesin.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
    if (reduceMotion) {
      tabAnimRef.current?.stop();
      tabAnimRef.current = null;
      tabOpacity.setValue(1);
      tabShiftX.setValue(0);
    }
  }, [reduceMotion, tabOpacity, tabShiftX]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (focusRafRef.current !== null) {
        cancelAnimationFrame(focusRafRef.current);
        focusRafRef.current = null;
      }
      tabAnimRef.current?.stop();
      tabAnimRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!shellVisible) {
      tabAnimRef.current?.stop();
      tabAnimRef.current = null;
      tabOpacity.setValue(1);
      tabShiftX.setValue(0);
    }
  }, [shellVisible, tabOpacity, tabShiftX]);

  useFocusEffect(
    useCallback(() => {
      if (focusRafRef.current !== null) cancelAnimationFrame(focusRafRef.current);
      focusRafRef.current = requestAnimationFrame(() => {
        focusRafRef.current = null;
        if (!mountedRef.current) return;
        setNow(new Date());
      });
      return () => {
        if (focusRafRef.current !== null) {
          cancelAnimationFrame(focusRafRef.current);
          focusRafRef.current = null;
        }
      };
    }, []),
  );

  const selectTab = useCallback(
    (nextTab: MainTab) => {
      if (nextTab === activeTab) {
        scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotionRef.current });
        return;
      }
      const dir = TAB_ORDER.indexOf(nextTab) > TAB_ORDER.indexOf(activeTab) ? 1 : -1;
      setActiveTab(nextTab);
      scrollRef.current?.scrollTo({ y: 0, animated: false });

      tabAnimRef.current?.stop();
      tabAnimRef.current = null;

      if (reduceMotionRef.current) {
        tabOpacity.setValue(1);
        tabShiftX.setValue(0);
        return;
      }

      tabOpacity.setValue(0);
      tabShiftX.setValue(dir * 16);
      const anim = Animated.parallel([
        Animated.timing(tabOpacity, {
          toValue: 1,
          duration: 185,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(tabShiftX, {
          toValue: 0,
          speed: 20,
          bounciness: 3,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      tabAnimRef.current = anim;
      anim.start();
    },
    [activeTab, tabOpacity, tabShiftX],
  );

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (shellVisible && gateTarget === null && !sheetOpen && activeTab !== 'home') {
          selectTab('home');
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [activeTab, gateTarget, selectTab, sheetOpen, shellVisible]),
  );

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  if (decision.kind === 'redirect') return <Redirect href={decision.href} />;
  if (decision.kind === 'retry_load') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={[styles.gatePage, narrow ? styles.pageNarrow : null]}>
          <Card style={styles.gateCard}>
            <View style={styles.gateBadgeWrap}>
              <Badge label="Bağlantı hatası" tone="danger" />
            </View>
            <View accessibilityRole="alert" style={styles.gateBody}>
              <Text style={styles.gateTitle}>Profiller yüklenemedi</Text>
              <Text style={styles.gateText}>
                Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.
              </Text>
            </View>
            <View style={styles.actions}>
              <Button title="Tekrar dene" disabled={signingOut} onPress={retryBootstrap} />
              <Button
                title={signingOut ? 'Çıkış yapılıyor...' : 'Çıkış yap'}
                variant="ghost"
                disabled={signingOut}
                onPress={() => {
                  void handleSignOut();
                }}
              />
            </View>
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }
  if (decision.kind === 'retry_pending') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={[styles.gatePage, narrow ? styles.pageNarrow : null]}>
          <Card style={styles.gateCard}>
            <View style={styles.gateBadgeWrap}>
              <Badge label="Hesap oluşturuldu" tone="success" />
            </View>
            <View accessibilityRole="alert" style={styles.gateBody}>
              <Text style={styles.gateTitle}>Profil kaydedilemedi</Text>
              <Text style={styles.gateText}>{retryPendingMessage(decision.pending.name)}</Text>
            </View>
            <View style={styles.actions}>
              <Button title="Tekrar dene" onPress={retryBootstrap} />
              <Button
                title="Bilgileri düzenle"
                variant="secondary"
                onPress={() => router.push('/child-setup')}
              />
            </View>
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }
  if (decision.kind === 'loading' || !child) {
    return (
      <SafeAreaView style={styles.safe}>
        <LoadingState message="Profiller yükleniyor..." />
      </SafeAreaView>
    );
  }
  if (!ready || !dailyReady) {
    return (
      <SafeAreaView style={styles.safe}>
        <LoadingState message="Beceri haritan hazırlanıyor..." />
      </SafeAreaView>
    );
  }

  const summary = buildHomeSummary(profile, bank.length);
  const streakDays = currentDayStreak(streak, istanbulDayKey(now));
  // Ana sayfa üst çubuğu ve Profil aynı toplamı göstersin (durak + konu testi + deneme).
  const allStars = totalStars(topicStars, adventure, examBest);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}
      >
        {activeTab === 'profile' ? null : activeTab === 'topics' ? (
          <ScreenTitle title="Konular" subtitle="Bir konu seç, testini çöz, yıldızları topla." />
        ) : activeTab === 'exam' ? (
          <ScreenTitle title="Deneme" subtitle="Gerçek sınav gibi dene." />
        ) : (
          <HomeTopBar
            childName={child.name}
            grade={child.grade}
            streak={streakDays}
            stars={allStars}
            compact={tiny}
          />
        )}

        <Animated.View
          style={[
            styles.tabContent,
            { opacity: tabOpacity, transform: [{ translateX: tabShiftX }] },
          ]}
        >
          {activeTab === 'home' ? (
            <View style={styles.homeWrap}>
              <AdventurePath
                adventure={adventure}
                onOpenStop={(n) => router.push({ pathname: '/study', params: { stop: String(n) } })}
                header={
                  <MissionCard
                    now={now}
                    missionCounts={missionCounts}
                    compact={tiny || (landscape && width < 760)}
                  />
                }
              />
            </View>
          ) : null}

          {activeTab === 'topics' ? (
            <TopicsTab
              key={child.id}
              landscape={landscape}
              narrow={narrow}
              onOpenTopic={(skill) => router.push({ pathname: '/topic', params: { skill } })}
            />
          ) : null}

          {activeTab === 'exam' ? (
            <ExamTab
              landscape={landscape}
              narrow={narrow}
              onOpenExam={(n) => router.push({ pathname: '/exam-intro', params: { n: String(n) } })}
            />
          ) : null}

          {activeTab === 'profile' ? (
            <ProfileTab
              key={child.id}
              childName={child.name}
              grade={child.grade}
              summary={summary}
              streakDays={streakDays}
              totalStars={allStars}
              currentStop={adventure.reached}
              landscape={landscape}
              narrow={narrow}
              onOpenSettings={() => router.push('/settings')}
              onSwitchChild={() => setGateTarget('sheet')}
              onOpenParent={() => setGateTarget('/parent')}
            />
          ) : null}
        </Animated.View>
      </ScrollView>

      <MainTabBar active={activeTab} landscape={landscape} onSelect={selectTab} />

      {gateTarget !== null ? (
        <ParentGate
          remember={gateTarget === '/parent'}
          onPass={() => {
            const target = gateTarget;
            setGateTarget(null);
            if (target === 'sheet') afterModalClose(() => setSheetOpen(true));
            else router.push(target);
          }}
          onCancel={() => setGateTarget(null)}
        />
      ) : null}

      <ChildSwitchSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  page: {
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.lg,
    flexGrow: 1,
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
    gap: S.md,
  },
  tabContent: {
    width: '100%',
  },
  homeWrap: {
    width: '100%',
    alignItems: 'center',
    gap: S.md,
  },
  actions: {
    gap: S.sm,
  },
  gatePage: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.lg,
    paddingBottom: S.xl,
  },
  gateCard: {
    width: '100%',
    maxWidth: 480,
  },
  gateBadgeWrap: {
    alignItems: 'flex-start',
  },
  gateBody: {
    gap: S.xs,
  },
  gateTitle: {
    ...T.heading,
  },
  gateText: {
    ...T.body,
    color: C.muted,
  },
});
