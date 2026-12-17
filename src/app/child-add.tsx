import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/BackHeader';
import { GradePicker } from '@/components/GradePicker';
import { ParentGate } from '@/components/ParentGate';
import { TextField } from '@/components/TextField';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Button, Card } from '@/components/ui';
import { CHILD_NAME_MAX_LENGTH, validateChildInput, type ChildGrade, type ChildInput } from '@/core/childForm';
import { clearChildAddGrant, hasChildAddGrant } from '@/core/parentGate';
import { useAddChild } from '@/hooks/useAddChild';

/** Yeni çocuk profili ekleme ekranı (`/child-add`). */
export default function ChildAdd() {
  const { width } = useLayout();
  const narrow = width < 420;
  const { busy, error, setError, submit } = useAddChild(() => router.dismissTo('/'));
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<ChildGrade>(1);
  const [pendingSubmit, setPendingSubmit] = useState<ChildInput | null>(null);

  useEffect(() => {
    return () => {
      clearChildAddGrant();
    };
  }, []);

  const runSubmit = async (childName: string, childGrade: ChildGrade) => {
    const ok = await submit(childName, childGrade);
    if (ok) clearChildAddGrant();
  };

  const handleSubmit = () => {
    if (busy) return;
    const checked = validateChildInput(name, grade);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    if (hasChildAddGrant(Date.now())) {
      void runSubmit(checked.value.name, checked.value.grade);
    } else {
      setPendingSubmit(checked.value);
    }
  };

  const handleBack = () => {
    if (busy) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.page, narrow ? styles.pageNarrow : null]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <BackHeader title="Çocuk ekle" subtitle="Yeni profil oluştur" onBack={handleBack} />

            <Card style={[styles.card, narrow ? styles.cardNarrow : null]}>
              <TextField
                label="Adı veya takma adı"
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError(null);
                }}
                editable={!busy}
                maxLength={CHILD_NAME_MAX_LENGTH}
                placeholder="Örn. Ela"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />

              <GradePicker
                label="Kaçıncı sınıf?"
                value={grade}
                onChange={(g) => {
                  setGrade(g);
                  if (error) setError(null);
                }}
                size="large"
                disabled={busy}
              />

              <Text style={styles.privacy}>🔒 Yalnızca takma ad ve sınıf saklanır.</Text>

              {error ? (
                <View style={styles.errorBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
                  <Text style={styles.error}>{error}</Text>
                </View>
              ) : null}

              <Button
                title={busy ? 'Ekleniyor...' : 'Ekle ve başla'}
                disabled={busy}
                onPress={handleSubmit}
              />
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {pendingSubmit ? (
        <ParentGate
          remember={false}
          onPass={() => {
            const payload = pendingSubmit;
            setPendingSubmit(null);
            void runSubmit(payload.name, payload.grade);
          }}
          onCancel={() => setPendingSubmit(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    padding: S.lg,
    paddingBottom: S.xl,
  },
  pageNarrow: {
    padding: S.md,
    paddingBottom: S.xl,
  },
  container: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: S.md,
  },
  card: {
    gap: S.md,
  },
  cardNarrow: {
    padding: S.md,
  },
  privacy: {
    ...T.caption,
    textAlign: 'center',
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
    textAlign: 'center',
  },
});
