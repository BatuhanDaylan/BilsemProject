import { Redirect, router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, useLayout } from '@/components/theme';
import { Button, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { SKILL_LABELS } from '@/core/types';
import { useProgress } from '@/state/progress';
import { useSession } from '@/state/session';

export default function Home() {
  const { profile, ready } = useProgress();
  const { child } = useSession();
  const { landscape } = useLayout();
  if (!child) return <Redirect href="/children" />;
  if (!ready) return <ActivityIndicator style={{ flex: 1 }} color={C.primary} />;

  const weak = weakestSkill(profile);
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.page, landscape && styles.row]}>
        <View style={[styles.col, { alignItems: 'center' }]}>
          <Text style={styles.title}>Merhaba {child?.name}!</Text>
          <Text style={styles.sub}>
            {weak ? `Bugün en çok ${SKILL_LABELS[weak]} çalışalım.` : 'Hadi başlayalım! Önce seni tanıyalım.'}
          </Text>
          <Button title="Çalış" onPress={() => router.push('/study')} />
          <Button title="Deneme Sınavı" variant="secondary" onPress={() => router.push('/exam')} />
        </View>
        <View style={[styles.col, styles.card]}>
          <Text style={styles.cardTitle}>Beceri haritan</Text>
          <SkillBars profile={profile} highlight={weak} />
          <Button title="Çocuk değiştir" variant="ghost" onPress={() => router.push('/children')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 24, flexGrow: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1, gap: 18, maxWidth: 560, alignSelf: 'center', width: '100%' },
  title: { fontSize: 40, fontWeight: '800', color: C.text },
  sub: { fontSize: 19, color: C.muted, textAlign: 'center', marginBottom: 8 },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 24, borderWidth: 2, borderColor: C.border },
  cardTitle: { fontSize: 22, fontWeight: '700', color: C.text },
});
