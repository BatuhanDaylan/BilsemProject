import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextField } from '@/components/TextField';
import { C } from '@/components/theme';
import { Button } from '@/components/ui';
import { addChild, listChildren, type Child } from '@/data/remote';
import { useSession } from '@/state/session';

/** "Kim çalışıyor?" — velinin çocukları; yeni çocuk ekleme (yalnızca takma ad + sınıf). */
export default function Children() {
  const { child: active, selectChild, signOut, session } = useSession();
  const [list, setList] = useState<Child[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listChildren()
      .then(setList)
      .catch(() => setError('Çocuklar yüklenemedi. İnternet bağlantını kontrol et.'));
  }, []);

  const choose = (c: Child) => {
    selectChild(c);
    router.replace('/');
  };

  const add = async () => {
    if (!name.trim()) return setError('Çocuğun adını (veya takma adını) yaz.');
    setBusy(true);
    setError(null);
    try {
      choose(await addChild(name, grade));
    } catch {
      setError('Eklenemedi. Ad 1-30 karakter olmalı; bağlantını kontrol et.');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Kim çalışıyor?</Text>

        {list === null && !error && <ActivityIndicator color={C.primary} />}
        <View style={styles.grid}>
          {list?.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => choose(c)}
              style={({ pressed }) => [styles.kid, c.id === active?.id && styles.kidActive, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.avatar}>{c.name.trim().charAt(0).toLocaleUpperCase('tr-TR')}</Text>
              <Text style={styles.kidName}>{c.name}</Text>
              <Text style={styles.muted}>{c.grade}. sınıf</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{list?.length ? 'Başka bir çocuk ekle' : 'İlk çocuğunu ekle'}</Text>
          <TextField label="Adı veya takma adı" value={name} onChangeText={setName} maxLength={30} placeholder="Örn. Ela" />
          <Text style={styles.label}>Sınıfı</Text>
          <View style={styles.grades}>
            {[1, 2, 3].map((g) => (
              <Pressable
                key={g}
                accessibilityRole="button"
                accessibilityState={{ selected: g === grade }}
                onPress={() => setGrade(g)}
                style={[styles.grade, g === grade && styles.gradeOn]}
              >
                <Text style={[styles.gradeText, g === grade && { color: C.primaryText }]}>{g}. sınıf</Text>
              </Pressable>
            ))}
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          <Button title={busy ? 'Ekleniyor...' : 'Ekle ve başla'} onPress={busy ? () => {} : add} />
        </View>

        {!!list?.length && <Button title="Veli paneli" variant="secondary" onPress={() => router.push('/parent')} />}
        <Text style={styles.muted}>Veli: {session?.user.email}</Text>
        <Button title="Çıkış yap" variant="ghost" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 20 },
  title: { fontSize: 34, fontWeight: '800', color: C.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center' },
  kid: {
    width: 150,
    alignItems: 'center',
    gap: 6,
    padding: 18,
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: C.border,
  },
  kidActive: { borderColor: C.primary },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.accent,
    color: C.primaryText,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 64,
    overflow: 'hidden',
  },
  kidName: { fontSize: 19, fontWeight: '700', color: C.text },
  card: {
    width: '100%',
    maxWidth: 480,
    gap: 14,
    backgroundColor: C.card,
    borderRadius: 24,
    padding: 24,
    borderWidth: 2,
    borderColor: C.border,
  },
  cardTitle: { fontSize: 20, fontWeight: '700', color: C.text },
  label: { fontSize: 16, fontWeight: '600', color: C.text },
  grades: { flexDirection: 'row', gap: 10 },
  grade: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 2, borderColor: C.primary, alignItems: 'center' },
  gradeOn: { backgroundColor: C.primary },
  gradeText: { fontSize: 17, fontWeight: '700', color: C.primary },
  error: { fontSize: 15, color: C.danger },
  muted: { fontSize: 15, color: C.muted },
});
