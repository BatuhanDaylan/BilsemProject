import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/BackHeader';
import { ChangePasswordCard } from '@/components/ChangePasswordCard';
import { S, T, useLayout } from '@/components/theme';
import { Card } from '@/components/ui';
import { useSession } from '@/state/session';

/** Veli hesabı şifre değiştirme ekranı (`/password`). */
export default function Password() {
  const { session } = useSession();
  const { width } = useLayout();
  const narrow = width < 420;
  const email = session?.user.email ?? null;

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
            <BackHeader title="Şifre değiştir" subtitle="Veli hesabı" />

            {email ? (
              <ChangePasswordCard email={email} />
            ) : (
              <Card>
                <Text style={styles.info}>
                  Bu hesap için e-posta adresi bulunamadı; şifre değiştirme kullanılamıyor.
                </Text>
              </Card>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  info: {
    ...T.body,
  },
});
