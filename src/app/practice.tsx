import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Button, Card, Difficulty, ScreenTitle } from '@/components/ui';
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_SKILLS, type Category } from '@/core/categories';
import { PROCEDURAL_SKILLS, SKILL_LABELS, SKILLS, type Skill } from '@/core/types';
import { useBank } from '@/state/bank';

type TopicSelection =
  | { kind: 'mixed' }
  | { kind: 'category'; category: Category }
  | { kind: 'skill'; skill: Skill };

const LEVELS = [
  { level: 1, label: 'Çok kolay' },
  { level: 2, label: 'Kolay' },
  { level: 3, label: 'Orta' },
  { level: 4, label: 'Zor' },
  { level: 5, label: 'Çok zor' },
] as const;

export default function Practice() {
  const bank = useBank();
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const availableSkills: readonly Skill[] = bank.length > 0 ? SKILLS : PROCEDURAL_SKILLS;
  const categorySections = CATEGORIES.map((category) => ({
    category,
    skills: CATEGORY_SKILLS[category].filter((s) => availableSkills.includes(s)),
  })).filter((sec) => sec.skills.length > 0);
  const [selection, setSelection] = useState<TopicSelection>({ kind: 'mixed' });
  const [level, setLevel] = useState<number | null>(null);
  const effectiveSelection: TopicSelection =
    selection.kind === 'skill' && !availableSkills.includes(selection.skill)
      ? { kind: 'mixed' }
      : selection.kind === 'category' && !categorySections.some((sec) => sec.category === selection.category)
        ? { kind: 'mixed' }
        : selection;

  const leave = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const start = () => {
    const params: { category?: Category; focus?: Skill; level?: string } = {};
    if (effectiveSelection.kind === 'category') params.category = effectiveSelection.category;
    if (effectiveSelection.kind === 'skill') params.focus = effectiveSelection.skill;
    if (level !== null) params.level = String(level);
    if (Object.keys(params).length) {
      router.push({ pathname: '/study', params });
    } else {
      router.push('/study');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, narrow && styles.pageNarrow]}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <ScreenTitle
              title="Ne çalışalım?"
              subtitle="Konu ve zorluk seç ya da karışık başla."
            />
          </View>
          <View style={styles.backWrap}>
            <Button title="Geri" variant="ghost" onPress={leave} />
          </View>
        </View>

        <View style={[styles.content, landscape && styles.contentLandscape]}>
          <Card style={[styles.card, narrow && styles.cardNarrow, landscape && styles.colHalf]}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Konu</Text>
              <Text style={styles.sectionSub}>
                Bir kategoriye, tek bir beceriye odaklanabilir ya da hepsinden karışık çalışabilirsin.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: effectiveSelection.kind === 'mixed' }}
              accessibilityLabel="Karışık (tüm konular)"
              onPress={() => setSelection({ kind: 'mixed' })}
              style={({ pressed }) => [
                styles.mixedChip,
                effectiveSelection.kind === 'mixed' && styles.skillChipOn,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.skillChipText,
                  effectiveSelection.kind === 'mixed' && styles.skillChipTextOn,
                ]}
              >
                Karışık (tüm konular)
              </Text>
            </Pressable>
            <View style={styles.categoryList}>
              {categorySections.map(({ category, skills }) => {
                const categorySelected =
                  effectiveSelection.kind === 'category' && effectiveSelection.category === category;
                return (
                  <View key={category} style={styles.categorySection}>
                    <View style={styles.categoryHeader}>
                      <Text accessibilityRole="header" style={styles.categoryTitle}>
                        {CATEGORY_LABELS[category]}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: categorySelected }}
                        accessibilityLabel={`${CATEGORY_LABELS[category]}, tümü`}
                        onPress={() => setSelection({ kind: 'category', category })}
                        style={({ pressed }) => [
                          styles.allChip,
                          categorySelected && styles.skillChipOn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.allChipText, categorySelected && styles.skillChipTextOn]}>
                          Tümü
                        </Text>
                      </Pressable>
                    </View>
                    <View style={styles.skillGrid}>
                      {skills.map((skill) => {
                        const skillSelected =
                          effectiveSelection.kind === 'skill' && effectiveSelection.skill === skill;
                        return (
                          <Pressable
                            key={skill}
                            accessibilityRole="button"
                            accessibilityState={{ selected: skillSelected }}
                            accessibilityLabel={SKILL_LABELS[skill]}
                            onPress={() => setSelection({ kind: 'skill', skill })}
                            style={({ pressed }) => [
                              styles.skillChip,
                              narrow && styles.skillChipNarrow,
                              skillSelected && styles.skillChipOn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text style={[styles.skillChipText, skillSelected && styles.skillChipTextOn]}>
                              {SKILL_LABELS[skill]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>

          <Card style={[styles.card, narrow && styles.cardNarrow, landscape && styles.colHalf]}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Zorluk</Text>
              <Text style={styles.sectionSub}>
                Otomatik mod sana en uygun seviyeyi kendisi ayarlar.
              </Text>
            </View>
            <View style={styles.levelList}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: level === null }}
                accessibilityLabel="Otomatik (önerilen), yetenek düzeyine göre kendiliğinden ayarlanır"
                onPress={() => setLevel(null)}
                style={({ pressed }) => [
                  styles.levelRow,
                  level === null && styles.levelRowOn,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.levelLeft}>
                  <View style={[styles.radio, level === null && styles.radioOn]}>
                    {level === null ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.levelTextWrap}>
                    <Text style={[styles.levelTitle, level === null && styles.levelTitleOn]}>
                      Otomatik (önerilen)
                    </Text>
                    <Text style={styles.levelSub}>
                      Yetenek düzeyine göre kendiliğinden ayarlanır
                    </Text>
                  </View>
                </View>
              </Pressable>

              {LEVELS.map((item) => {
                const selected = level === item.level;
                return (
                  <Pressable
                    key={item.level}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Seviye ${item.level}, ${item.label}`}
                    onPress={() => setLevel(item.level)}
                    style={({ pressed }) => [
                      styles.levelRow,
                      selected && styles.levelRowOn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.levelLeft}>
                      <View style={[styles.radio, selected && styles.radioOn]}>
                        {selected ? <View style={styles.radioDot} /> : null}
                      </View>
                      <Text style={[styles.levelTitle, selected && styles.levelTitleOn]}>
                        {item.level}. {item.label}
                      </Text>
                    </View>
                    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                      <Difficulty level={item.level} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </View>

        <View style={styles.startWrap}>
          <Button title="Başla" onPress={start} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    flexGrow: 1,
    padding: S.lg,
    paddingBottom: S.xl,
    gap: S.lg,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
    gap: S.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: S.sm,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  backWrap: {
    flexShrink: 0,
  },
  content: {
    width: '100%',
    gap: S.md,
  },
  contentLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  colHalf: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  card: {
    gap: S.md,
  },
  cardNarrow: {
    padding: S.md,
  },
  sectionHead: {
    gap: 2,
  },
  sectionTitle: {
    ...T.heading,
  },
  sectionSub: {
    ...T.caption,
  },
  mixedChip: {
    width: '100%',
    minHeight: 48,
    paddingVertical: S.sm,
    paddingHorizontal: S.md,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  categoryList: {
    gap: S.md,
  },
  categorySection: {
    gap: S.sm,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: S.sm,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  categoryTitle: {
    ...T.label,
    color: C.text,
    flexShrink: 1,
    minWidth: 0,
  },
  allChip: {
    minHeight: 40,
    paddingHorizontal: S.md,
    paddingVertical: 6,
    borderRadius: R.pill,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderColor: C.border,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  allChipText: {
    ...T.caption,
    fontWeight: '700',
    color: C.text,
  },
  skillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.sm,
  },
  skillChip: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 148,
    minHeight: 48,
    paddingVertical: S.sm,
    paddingHorizontal: S.sm,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  skillChipNarrow: {
    minWidth: 120,
  },
  skillChipOn: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  skillChipText: {
    ...T.label,
    color: C.text,
    textAlign: 'center',
    flexShrink: 1,
    maxWidth: '100%',
  },
  skillChipTextOn: {
    color: C.primaryText,
  },
  levelList: {
    gap: S.sm,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: S.sm,
    minHeight: 52,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  levelRowOn: {
    backgroundColor: C.primarySoft,
    borderColor: C.primary,
  },
  levelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    flex: 1,
    minWidth: 0,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.borderStrong,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOn: {
    borderColor: C.primary,
    backgroundColor: C.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: R.pill,
    backgroundColor: C.primaryText,
  },
  levelTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  levelTitle: {
    ...T.label,
    color: C.text,
    flexShrink: 1,
  },
  levelTitleOn: {
    color: C.primaryDark,
  },
  levelSub: {
    ...T.caption,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  startWrap: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
});
