import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextField } from '@/components/TextField';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle } from '@/components/ui';
import { addChild, listChildren, type Child } from '@/data/remote';
import { useSession } from '@/state/session';

/** "Kim çalışıyor?" — velinin çocukları; yeni çocuk ekleme (yalnızca takma ad + sınıf). */
export default function Children() {
  const { child: active, selectChild, signOut, session } = useSession();
  const { landscape } = useLayout();
  const [list, setList] = useState<Child[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listChildren()
      .then(setList)
      .catch(() => setError('Çocuk profilleri yüklenemedi. İnternet bağlantınızı kontrol edin.'));
  }, []);

  const choose = (c: Child) => {
    selectChild(c);
    router.replace('/');
  };

  const add = async () => {
    if (!name.trim()) return setError('Lütfen çocuğunuzun adını veya takma adını yazın.');
    setBusy(true);
    setError(null);
    try {
      choose(await addChild(name, grade));
    } catch {
      setError('Profil eklenemedi. Ad 1-30 karakter olmalı; bağlantınızı kontrol edin.');
      setBusy(false);
    }
  };

  const hasChildren = !!list?.length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <ScreenTitle
          title="Kim çalışıyor?"
          subtitle={
            hasChildren
              ? 'Kendi kartına dokun, hemen başlayalım.'
              : 'Başlamak için aşağıdan bir çocuk profili ekleyin.'
          }
          align="center"
        />

        {list === null && !error ? <ActivityIndicator color={C.primary} /> : null}

        <View style={[styles.content, landscape && hasChildren && styles.contentLandscape]}>
          {hasChildren ? (
            <View style={[styles.kidsCol, landscape && styles.colHalf]}>
              <View style={styles.grid}>
                {list?.map((c) => {
                  const isActive = c.id === active?.id;
                  return (
                    <Pressable
                      key={c.id}
                      accessibilityRole="button"
                      onPress={() => choose(c)}
                      style={({ pressed }) => [
                        styles.kid,
                        isActive && styles.kidActive,
                        pressed && styles.kidPressed,
                      ]}
                    >
                      <View style={[styles.avatarWrap, isActive && styles.avatarWrapActive]}>
                        <Text style={styles.avatar}>{c.name.trim().charAt(0).toLocaleUpperCase('tr-TR')}</Text>
                      </View>
                      <Text style={styles.kidName} numberOfLines={1}>
                        {c.name}
                      </Text>
                      <Text style={styles.muted}>{c.grade}. sınıf</Text>
                      {isActive ? <Badge label="Seçili" tone="primary" /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <Card style={[styles.card, landscape && hasChildren && styles.colHalf]}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>
                {hasChildren ? 'Başka bir çocuk ekleyin' : 'İlk çocuğunuzu ekleyin'}
              </Text>
              <Text style={styles.privacy}>
                Çocuğunuzun yalnızca takma adını ve sınıfını saklıyoruz.
              </Text>
            </View>

            <TextField
              label="Adı veya takma adı"
              value={name}
              onChangeText={setName}
              maxLength={30}
              placeholder="Örn. Ela"
            />

            <View style={styles.gradeSection}>
              <Text style={styles.label}>Sınıfı</Text>
              <View style={styles.grades}>
                {[1, 2, 3].map((g) => {
                  const selected = g === grade;
                  return (
                    <Pressable
                      key={g}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setGrade(g)}
                      style={({ pressed }) => [
                        styles.grade,
                        selected && styles.gradeOn,
                        pressed && styles.gradePressed,
                      ]}
                    >
                      <Text style={[styles.gradeText, selected && styles.gradeTextOn]}>{g}. sınıf</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}

            <Button title={busy ? 'Ekleniyor...' : 'Ekle ve başla'} onPress={busy ? () => {} : add} />
          </Card>
        </View>

        <View style={styles.footer}>
          {hasChildren ? (
            <Button title="Veli paneli" variant="secondary" onPress={() => router.push('/parent')} />
          ) : null}
          <View style={styles.accountRow}>
            <Text style={styles.muted}>Veli hesabı: {session?.user.email}</Text>
            <Button title="Çıkış yap" variant="ghost" onPress={signOut} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: S.lg,
    gap: S.lg,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: S.lg,
  },
  contentLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  colHalf: {
    flex: 1,
    flexBasis: 0, // width: '100%' ile birlikte iki sütun taşmasın (cross-review)
    minWidth: 0,
  },
  kidsCol: {
    width: '100%',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: S.md,
    justifyContent: 'center',
  },
  kid: {
    width: 156,
    alignItems: 'center',
    gap: S.xs,
    paddingVertical: S.md,
    paddingHorizontal: S.sm,
    backgroundColor: C.card,
    borderRadius: R.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: C.border,
    ...SHADOW.card,
  },
  kidActive: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  kidPressed: {
    transform: [{ scale: 0.97 }],
    borderBottomWidth: 3,
  },
  avatarWrap: {
    width: 64,
    height: 64,
    borderRadius: R.pill,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapActive: {
    backgroundColor: C.primary,
  },
  avatar: {
    color: C.primaryText,
    fontSize: 28,
    fontWeight: '800',
  },
  kidName: {
    ...T.heading,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 480,
  },
  cardHead: {
    gap: S.xs,
  },
  cardTitle: {
    ...T.heading,
  },
  privacy: {
    ...T.caption,
  },
  gradeSection: {
    gap: S.xs,
  },
  label: {
    ...T.label,
  },
  grades: {
    flexDirection: 'row',
    gap: S.sm,
  },
  grade: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: R.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
  },
  gradeOn: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  gradePressed: {
    transform: [{ scale: 0.98 }],
  },
  gradeText: {
    ...T.label,
    color: C.text,
  },
  gradeTextOn: {
    color: C.primaryText,
  },
  errorBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  error: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    gap: S.sm,
    width: '100%',
  },
  accountRow: {
    alignItems: 'center',
    gap: S.xs,
  },
  muted: {
    ...T.caption,
  },
});
