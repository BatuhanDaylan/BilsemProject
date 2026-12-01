import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { SKILL_LABELS } from '@/core/types';
import { useProgress } from '@/state/progress';
import { useSession } from '@/state/session';

export default function Home() {
  const { profile, ready } = useProgress();
  const { child } = useSession();
  const { landscape } = useLayout();
  if (!child) return <Redirect href="/children" />;
  if (!ready) return <ActivityIndicator style={styles.safe} color={C.primary} />;

  const weak = weakestSkill(profile);
  const mascotMessage = weak
    ? `Bugün biraz ${SKILL_LABELS[weak]} çalışalım mı? Birlikte çok iyi gideceğiz.`
    : 'Hadi birlikte başlayalım. Önce seni biraz tanıyalım.';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, landscape && styles.row]}>
        <View style={styles.col}>
          <View style={styles.hero}>
            <Image
              source={require('@/assets/images/maskot.jpg')}
              contentFit="contain"
              accessibilityLabel="Bilsem maskotu"
              style={styles.mascot}
            />
            <View style={styles.bubble}>
              <Text style={styles.greeting}>Merhaba {child?.name}</Text>
              <Text style={styles.bubbleText}>{mascotMessage}</Text>
            </View>
          </View>

          <Card style={styles.actionCard}>
            <Text style={styles.actionLead}>Nereden başlamak istersin?</Text>
            <View style={styles.actions}>
              <Button title="Çalış" onPress={() => router.push('/study')} />
              <Button title="Deneme Sınavı" variant="secondary" onPress={() => router.push('/exam')} />
            </View>
          </Card>
        </View>

        <Card style={styles.col}>
          <View style={styles.mapHeader}>
            <ScreenTitle title="Beceri haritan" subtitle="Çözdükçe çubuklar dolacak." />
            <Badge label={`${child.grade}. sınıf`} tone="accent" />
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
    gap: S.lg,
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 1080,
    width: '100%',
    alignSelf: 'center',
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
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  mascot: {
    width: 108,
    height: 108,
  },
  bubble: {
    flex: 1,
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
  switchWrap: {
    alignItems: 'center',
  },
});
