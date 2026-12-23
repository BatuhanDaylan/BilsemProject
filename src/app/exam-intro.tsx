import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/BackHeader';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Button, Card } from '@/components/ui';
import { EXAM_LENGTH, parseDeneme, QUESTION_SECONDS } from '@/core/exam';
import { useProgress } from '@/state/progress';

const RULES = [
  { icon: '📚', title: `${EXAM_LENGTH} soru`, text: 'Bütün soru türleri karışık gelir, kolaydan zora gider.' },
  {
    icon: '⏱️',
    title: 'Her sorunun süresi var',
    text: `Her soru için ${QUESTION_SECONDS} saniyen var. Süre bitince sıradaki soruya geçilir.`,
  },
  { icon: '✅', title: 'Cevaplar sonda açılır', text: 'Doğru mu yanlış mı, deneme bitince görürsün.' },
  { icon: '⚠️', title: 'Yarıda bırakma', text: 'Denemeden çıkarsan sonucun kaydedilmez.' },
] as const;

/** Deneme giriş sayfası (Plus tarzı): hazır mısın + en iyi sonuç + kurallar + Denemeye başla. */
export default function ExamIntro() {
  const { n } = useLocalSearchParams<{ n?: string }>();
  const deneme = parseDeneme(n);
  const { examBest } = useProgress();
  const { width } = useLayout();
  const narrow = width < 420;
  if (deneme === null) return <Redirect href="/" />;
  const best = examBest[deneme];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}>
        <View style={styles.container}>
          <BackHeader title={`${deneme}. Deneme`} subtitle={`${EXAM_LENGTH} soru · BİLSEM tarzı deneme`} />

          <Card style={[styles.hero, narrow ? styles.heroNarrow : null]}>
            <View style={[styles.num, narrow ? styles.numNarrow : null]}>
              <Text style={styles.numText}>{deneme}</Text>
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>Hazır mısın?</Text>
              <Text style={styles.heroSub}>
                {best !== undefined
                  ? `En iyi sonucun: ${best}/${EXAM_LENGTH}. Rekorunu geçebilir misin?`
                  : 'İlk kez çözeceksin. Sakin ol, her soruyu dikkatle oku.'}
              </Text>
            </View>
            {narrow ? null : (
              <Image
                source={require('@/assets/images/maskot-dusunme.png')}
                contentFit="contain"
                accessible
                accessibilityLabel="Bilsem maskotu"
                style={styles.mascot}
              />
            )}
          </Card>

          <Text accessibilityRole="header" style={styles.section}>
            Deneme kuralları
          </Text>
          <Card style={styles.rules}>
            {RULES.map((r, i) => (
              <View key={r.title} style={[styles.rule, i > 0 ? styles.ruleBorder : null]} accessible>
                <Text style={styles.ruleIcon} accessibilityElementsHidden importantForAccessibility="no">
                  {r.icon}
                </Text>
                <View style={styles.ruleBody}>
                  <Text style={styles.ruleTitle}>{r.title}</Text>
                  <Text style={styles.ruleText}>{r.text}</Text>
                </View>
              </View>
            ))}
          </Card>

          <View style={styles.tip}>
            <Text style={styles.tipTitle}>İpucu</Text>
            <Text style={styles.tipText}>Sessiz bir yerde, dinlenmiş olarak çöz. Emin olmadığın soruda şıkları tek tek ele.</Text>
          </View>

          <Button
            title="Denemeye başla"
            onPress={() => router.push({ pathname: '/exam', params: { n: String(deneme) } })}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: { flexGrow: 1, padding: S.lg, paddingBottom: S.xl },
  pageNarrow: { padding: S.md, paddingBottom: S.xl },
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', gap: S.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  heroNarrow: { padding: S.md },
  numNarrow: { width: 52, height: 52 },
  num: {
    width: 64,
    height: 64,
    borderRadius: R.pill,
    backgroundColor: C.warmSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 34, fontWeight: '800', color: C.primary },
  heroText: { flex: 1, minWidth: 0, gap: 4 },
  heroTitle: { ...T.title, fontSize: 24, lineHeight: 30 },
  heroSub: { ...T.body, color: C.muted, fontSize: 15, lineHeight: 21 },
  mascot: { width: 64, height: 72 },
  section: { ...T.heading, fontWeight: '800', marginTop: S.xs },
  rules: { paddingVertical: S.xs },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: S.md, paddingVertical: S.sm + 2 },
  ruleBorder: { borderTopWidth: 1.5, borderTopColor: C.border },
  ruleIcon: { fontSize: 30, lineHeight: 38, width: 40, textAlign: 'center' },
  ruleBody: { flex: 1, minWidth: 0, gap: 2 },
  ruleTitle: { ...T.label, fontSize: 17 },
  ruleText: { ...T.body, color: C.muted, fontSize: 15, lineHeight: 21 },
  tip: { backgroundColor: C.primarySoft, borderRadius: R.lg, padding: S.md, gap: 4 },
  tipTitle: { ...T.label, color: C.primary },
  tipText: { ...T.body, fontSize: 15, lineHeight: 21 },
});
