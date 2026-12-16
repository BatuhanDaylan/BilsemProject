import { Image } from 'expo-image';
import { Redirect, router, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, LoadingState, ScreenTitle, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { homeGateDecision, retryPendingMessage } from '@/core/homeGate';
import { SKILL_LABELS } from '@/core/types';
import { useProgress } from '@/state/progress';
import { useSession } from '@/state/session';

export default function Home() {
  const { profile, ready } = useProgress();
  const { child, bootstrap, retryBootstrap, signOut } = useSession();
  const { landscape, width } = useLayout();
  const [signingOut, setSigningOut] = useState(false);
  const narrow = width < 420;
  const tiny = width < 380;

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const decision = homeGateDecision(child !== null, bootstrap);
  if (decision.kind === 'redirect') return <Redirect href={decision.href} />;
  if (decision.kind === 'retry_load') {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={[styles.gatePage, narrow && styles.pageNarrow]}>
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
        <ScrollView contentContainerStyle={[styles.gatePage, narrow && styles.pageNarrow]}>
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
  if (!ready) {
    return (
      <SafeAreaView style={styles.safe}>
        <LoadingState message="Beceri haritan hazırlanıyor..." />
      </SafeAreaView>
    );
  }

  const weak = weakestSkill(profile);
  const totalAttempts = Object.values(profile).reduce((sum, s) => sum + s.attempts, 0);
  const mascotMessage = weak
    ? `Bugün biraz ${SKILL_LABELS[weak]} çalışalım mı? Birlikte çok iyi gideceğiz.`
    : 'Hadi birlikte başlayalım! Önce seni biraz tanıyalım.';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          narrow && styles.pageNarrow,
          landscape && styles.row,
        ]}
      >
        <View style={[styles.col, landscape && styles.colLandscape]}>
          <View style={styles.hero}>
            <Image
              source={require('@/assets/images/maskot.png')}
              contentFit="contain"
              accessible
              accessibilityLabel="Bilsem maskotu"
              style={[styles.mascot, tiny && styles.mascotSmall]}
            />
            <View style={styles.bubble}>
              <Text style={styles.greeting} numberOfLines={2} ellipsizeMode="tail">
                Merhaba, {child.name}!
              </Text>
              <Text style={styles.bubbleText}>{mascotMessage}</Text>
            </View>
          </View>

          <Card style={styles.actionCard}>
            <Text style={styles.actionLead}>Nereden başlamak istersin?</Text>
            <View style={styles.actions}>
              <Button title="Çalış" onPress={() => router.push('/study')} />
              <Button
                title="Konu ve zorluk seç"
                variant="ghost"
                onPress={() => router.push('/practice' as Href)}
              />
              <Button title="Deneme Sınavı" variant="secondary" onPress={() => router.push('/exam')} />
            </View>
          </Card>
        </View>

        <Card style={[styles.col, landscape && styles.colLandscape]}>
          <View style={styles.mapHeader}>
            <View style={styles.mapTitleWrap}>
              <ScreenTitle
                title="Beceri haritan"
                subtitle={
                  totalAttempts > 0
                    ? 'Çözdükçe beceri çubukların dolacak.'
                    : 'İlk sorularını çözdüğünde beceri çubukların dolmaya başlayacak.'
                }
              />
            </View>
            <View style={styles.gradeBadgeWrap}>
              <Badge label={`${child.grade}. sınıf`} tone="accent" />
            </View>
          </View>
          <SkillBars profile={profile} highlight={weak} />
          <View style={styles.switchWrap}>
            <Button title="Çocuk değiştir" variant="ghost" onPress={() => router.push('/children')} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.lg,
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  col: {
    flex: 1,
    gap: S.md,
    maxWidth: 520,
    alignSelf: 'center',
    width: '100%',
  },
  colLandscape: {
    flexBasis: 0,
    minWidth: 0,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  mascot: {
    width: 108,
    height: 108,
    flexShrink: 0,
  },
  mascotSmall: {
    width: 88,
    height: 88,
  },
  bubble: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.card,
    borderRadius: R.xl,
    borderWidth: 2,
    borderColor: C.border,
    padding: S.md,
    gap: S.xs,
    ...SHADOW.card,
  },
  greeting: {
    ...T.title,
  },
  bubbleText: {
    ...T.body,
    color: C.muted,
  },
  actionCard: {
    gap: S.md,
  },
  actionLead: {
    ...T.heading,
    textAlign: 'center',
  },
  actions: {
    gap: S.sm,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: S.sm,
  },
  mapTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  gradeBadgeWrap: {
    flexShrink: 0,
  },
  switchWrap: {
    alignItems: 'center',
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
