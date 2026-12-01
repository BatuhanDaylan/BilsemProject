import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, useLayout } from '@/components/theme';
import { Button, SkillBars } from '@/components/ui';
import { weakestSkill } from '@/core/adaptive';
import { SKILL_LABELS, SKILLS } from '@/core/types';
import { useProgress } from '@/state/progress';

export default function Results() {
  const { profile, lastSession } = useProgress();
  const { landscape } = useLayout();
  if (!lastSession) return <Redirect href="/" />;

  const { answers, mode, timedOut } = lastSession;
  const correct = answers.filter((a) => a.correct).length;
  const weak = weakestSkill(profile);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.page, landscape && { flexDirection: 'row' }]}>
        <View style={[styles.col, { alignItems: 'center' }]}>
          <Text style={styles.title}>{mode === 'exam' ? 'Deneme bitti!' : 'Çalışma bitti!'}</Text>
          {timedOut && <Text style={styles.sub}>Süre doldu.</Text>}
          <Text style={styles.score}>
            {correct} / {answers.length}
          </Text>
          <Text style={styles.sub}>doğru cevap</Text>

          <View style={[styles.card, { alignSelf: 'stretch', gap: 8 }]}>
            {SKILLS.map((s) => {
              const mine = answers.filter((a) => a.skill === s);
              if (!mine.length) return null;
              return (
                <View key={s} style={styles.line}>
                  <Text style={styles.label}>{SKILL_LABELS[s]}</Text>
                  <Text style={styles.label}>
                    {mine.filter((a) => a.correct).length} / {mine.length}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.col, styles.card]}>
          <Text style={styles.cardTitle}>Beceri haritan</Text>
          <SkillBars profile={profile} highlight={weak} />
          {weak && (
            <Button
              title={`${SKILL_LABELS[weak]} çalış`}
              onPress={() => router.replace({ pathname: '/study', params: { focus: weak } })}
            />
          )}
          <Button title="Ana sayfa" variant="secondary" onPress={() => router.replace('/')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 24, flexGrow: 1, justifyContent: 'center' },
  col: { flex: 1, gap: 14, maxWidth: 560, alignSelf: 'center', width: '100%' },
  title: { fontSize: 32, fontWeight: '800', color: C.text },
  score: { fontSize: 64, fontWeight: '800', color: C.primary },
  sub: { fontSize: 18, color: C.muted },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 24, borderWidth: 2, borderColor: C.border, gap: 16 },
  cardTitle: { fontSize: 22, fontWeight: '700', color: C.text },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 17, color: C.text },
});
