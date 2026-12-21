import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceContent } from '@/components/QuestionCard';
import { StimulusView } from '@/components/StimulusView';
import { generateQuestion } from '@/core/generators';
import { mulberry32 } from '@/core/random';
import { PROCEDURAL_SKILLS, SKILL_LABELS, type ProceduralSkill, type Question } from '@/core/types';
import { useLayout } from '@/components/theme';
import { VARIANTS } from '@/core/variants';

/**
 * Geliştirici soru kataloğu: /katalog?skill=matrix → her tip için zorluk 1, 3, 5 örneği (çıkmıyorsa en yakın zorluk),
 * doğru seçenek yeşil çerçeveli. Soru denetimi ve ekran görüntüsü için; yalnızca __DEV__ (bkz. _layout.tsx).
 */
function sample(skill: ProceduralSkill, variant: string, d: number, seed: number): Question | null {
  for (const dd of [d, d + 1, d - 1, d + 2, d - 2].filter((x) => x >= 1 && x <= 5)) {
    const rng = mulberry32(seed * 1000 + dd);
    for (let i = 0; i < 150; i++) {
      const q = generateQuestion(rng, skill, dd);
      if (q.variant === variant) return q;
    }
  }
  return null;
}

export default function Katalog() {
  // variant: yalnız o tip (uzun katalogda kaydırmadan denetim için).
  const { skill: raw, seed: rawSeed, variant: only } = useLocalSearchParams<{ skill?: string; seed?: string; variant?: string }>();
  const skill = (PROCEDURAL_SKILLS as readonly string[]).includes(raw ?? '') ? (raw as ProceduralSkill) : null;
  const seed = Number(rawSeed) || 1;
  // Seçenek boyutları QuestionCard'ın dikey telefon hesabıyla aynı (katalogu ~412 px pencerede aç).
  const { width, unit } = useLayout();
  const sizeOf = (q: Question) => {
    const perRow = q.options.length > 4 ? 3 : 2;
    const maxOpt = (width - 32 - (perRow === 3 ? 12 : 16) * (perRow - 1)) / perRow;
    const opt = Math.max(64, Math.min(unit * 1.3, maxOpt));
    const seq = q.options.some((o) => o.type === 'figures' || o.type === 'emojiSequence');
    const digits = Math.max(1, ...q.options.map((o) => (o.type === 'number' ? String(o.value).length : 1)));
    return {
      opt,
      w: seq ? Math.min(maxOpt, Math.max(opt, unit * 1.8)) : opt,
      h: seq ? Math.max(68, Math.round(opt * 0.72)) : opt,
      numScale: digits >= 4 ? 0.25 : digits === 3 ? 0.3 : digits === 2 ? 0.38 : 0.42,
    };
  };
  if (!skill) return <Text style={styles.h1}>?skill= {PROCEDURAL_SKILLS.join(', ')}</Text>;
  const shown = new Set<string>();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h1}>{SKILL_LABELS[skill]}</Text>
      {Object.entries(VARIANTS[skill]).filter(([v]) => !only || v === only).map(([variant, label]) => (
        <View key={variant} style={styles.variant}>
          <Text style={styles.h2}>
            {label} ({variant})
          </Text>
          <View style={styles.row}>
            {[1, 3, 5].map((d) => {
              const q = sample(skill, variant, d, seed);
              if (!q || shown.has(q.id)) return null;
              shown.add(q.id);
              return (
                <View key={d} style={[styles.card, { width }]}>
                  <Text style={styles.meta}>
                    zorluk {q.difficulty} · {q.id}
                  </Text>
                  <Text style={styles.prompt}>{q.prompt}</Text>
                  <StimulusView stimulus={q.stimulus} />
                  <View style={styles.options}>
                    {q.options.map((o, i) => {
                      const z = sizeOf(q);
                      return (
                        <View key={i} style={[styles.option, { width: z.w, height: z.h }, i === q.answerIndex && styles.correct]}>
                          <ChoiceContent choice={o} size={z.opt} width={z.w} height={z.h} numScale={z.numScale} />
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 0, gap: 16, backgroundColor: '#fff' },
  h1: { fontSize: 22, fontWeight: '800' },
  h2: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  variant: { borderTopWidth: 2, borderColor: '#ccc', paddingTop: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { paddingVertical: 8, paddingHorizontal: 0, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, gap: 6, alignItems: 'center' },
  meta: { fontSize: 11, color: '#888', alignSelf: 'flex-start' },
  prompt: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  option: { borderWidth: 2, borderColor: '#ddd', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  correct: { borderColor: '#1a9e3f', borderWidth: 4 },
});
