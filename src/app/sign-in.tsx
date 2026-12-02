import { Image } from 'expo-image';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextField } from '@/components/TextField';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle } from '@/components/ui';
import { supabase, supabaseConfigError } from '@/data/supabase';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  user_already_exists: 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyebilirsiniz.',
  weak_password: 'Şifre çok zayıf; en az 6 karakter kullanın.',
  email_address_invalid: 'Geçerli bir e-posta adresi girin.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı; biraz sonra tekrar deneyin.',
};

/** Veli girişi/kaydı. Başarılı oturumda kök düzen kendiliğinden yönlendirir. */
export default function SignIn() {
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(supabaseConfigError);

  const submit = async () => {
    if (!email.trim() || password.length < 6) {
      return setMessage('E-posta adresinizi ve en az 6 karakterli şifrenizi girin.');
    }
    setBusy(true);
    setMessage(null);
    const creds = { email: email.trim(), password };
    const { data, error } =
      mode === 'in' ? await supabase.auth.signInWithPassword(creds) : await supabase.auth.signUp(creds);
    setBusy(false);
    if (error) return setMessage((error.code && MESSAGES[error.code]) || error.message);
    if (mode === 'up' && !data.session) {
      setMessage('Hesabınız açıldı. E-postanıza gelen bağlantıyla onaylayıp giriş yapabilirsiniz.');
    }
  };

  const isSuccess = !!message && message.startsWith('Hesabınız açıldı');

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.page,
            narrow && styles.pageNarrow,
            landscape && styles.pageLandscape,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.hero, landscape && styles.heroLandscape]}>
            <Image
              source={require('@/assets/images/maskot.jpg')}
              contentFit="contain"
              accessible
              accessibilityLabel="Bilsem maskotu"
              style={[
                styles.mascot,
                tiny && styles.mascotSmall,
                landscape && styles.mascotLandscape,
              ]}
            />
            <ScreenTitle
              title="Bilsem Hazırlık"
              subtitle="Çocuğunuzun ilerlemesi güvenle veli hesabınızda saklanır."
              align="center"
            />
          </View>

          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Badge label={mode === 'in' ? 'Veli girişi' : 'Yeni veli hesabı'} tone="primary" />
              <Text style={styles.cardLead}>
                {mode === 'in'
                  ? 'Kayıtlı e-posta adresinizle devam edin.'
                  : 'Birkaç saniyede ücretsiz veli hesabı oluşturun.'}
              </Text>
            </View>

            <TextField
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              placeholder="ornek@eposta.com"
            />
            <TextField
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              returnKeyType="done"
              placeholder="En az 6 karakter"
              onSubmitEditing={submit}
            />

            {message ? (
              <View
                style={[styles.messageBox, isSuccess && styles.messageBoxSuccess]}
                accessibilityRole={isSuccess ? 'text' : 'alert'}
                accessibilityLiveRegion="polite"
              >
                <Text style={[styles.message, isSuccess && styles.messageSuccess]}>{message}</Text>
              </View>
            ) : null}

            <View style={styles.actions}>
              <Button
                title={
                  busy
                    ? mode === 'in'
                      ? 'Giriş yapılıyor...'
                      : 'Hesap oluşturuluyor...'
                    : mode === 'in'
                      ? 'Giriş yap'
                      : 'Hesap oluştur'
                }
                disabled={busy}
                onPress={busy ? () => {} : submit}
              />
              <Button
                title={mode === 'in' ? 'Hesabınız yok mu? Kayıt olun' : 'Hesabınız var mı? Giriş yapın'}
                variant="ghost"
                disabled={busy}
                onPress={() => {
                  setMode(mode === 'in' ? 'up' : 'in');
                  setMessage(supabaseConfigError);
                }}
              />
            </View>

            <Text style={styles.privacy}>
              Çocuğunuzun yalnızca takma adını ve sınıfını saklıyoruz; kişisel bilgi talep edilmez.
            </Text>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  },
  pageLandscape: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: S.xl,
  },
  hero: {
    alignItems: 'center',
    gap: S.sm,
    maxWidth: 420,
    width: '100%',
  },
  heroLandscape: {
    flex: 1,
    maxWidth: 360,
  },
  mascot: {
    width: 112,
    height: 112,
  },
  mascotSmall: {
    width: 92,
    height: 92,
  },
  mascotLandscape: {
    width: 140,
    height: 140,
  },
  card: {
    width: '100%',
    maxWidth: 460,
  },
  cardHeader: {
    alignItems: 'flex-start',
    gap: S.xs,
  },
  cardLead: {
    ...T.caption,
  },
  messageBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  messageBoxSuccess: {
    backgroundColor: C.successBg,
    borderColor: C.success,
  },
  message: {
    ...T.caption,
    color: C.danger,
    fontWeight: '600',
    textAlign: 'center',
  },
  messageSuccess: {
    color: C.success,
  },
  actions: {
    gap: S.xs,
    marginTop: S.xs,
  },
  privacy: {
    ...T.caption,
    textAlign: 'center',
  },
});
