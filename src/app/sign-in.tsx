import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextField } from '@/components/TextField';
import { C } from '@/components/theme';
import { Button } from '@/components/ui';
import { supabase, supabaseConfigError } from '@/data/supabase';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  user_already_exists: 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.',
  weak_password: 'Şifre çok zayıf; en az 6 karakter kullan.',
  email_address_invalid: 'Geçerli bir e-posta adresi gir.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı; biraz sonra tekrar dene.',
};

/** Veli girişi/kaydı. Başarılı oturumda kök düzen kendiliğinden yönlendirir. */
export default function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(supabaseConfigError);

  const submit = async () => {
    if (!email.trim() || password.length < 6) return setMessage('E-posta ve en az 6 karakterli şifre gir.');
    setBusy(true);
    setMessage(null);
    const creds = { email: email.trim(), password };
    const { data, error } =
      mode === 'in' ? await supabase.auth.signInWithPassword(creds) : await supabase.auth.signUp(creds);
    setBusy(false);
    if (error) return setMessage((error.code && MESSAGES[error.code]) || error.message);
    if (mode === 'up' && !data.session) setMessage('Hesap açıldı. E-postana gelen bağlantıyla onaylayıp giriş yap.');
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.title}>Bilsem Hazırlık</Text>
            <Text style={styles.sub}>
              {mode === 'in' ? 'Veli girişi' : 'Veli hesabı oluştur'} · çocuğunun ilerlemesi bu hesapta saklanır
            </Text>
            <TextField
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="ornek@eposta.com"
            />
            <TextField
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              placeholder="En az 6 karakter"
              onSubmitEditing={submit}
            />
            {message && <Text style={styles.message}>{message}</Text>}
            <Button title={busy ? 'Bekle...' : mode === 'in' ? 'Giriş yap' : 'Hesap oluştur'} onPress={busy ? () => {} : submit} />
            <Button
              title={mode === 'in' ? 'Hesabın yok mu? Kayıt ol' : 'Hesabın var mı? Giriş yap'}
              variant="ghost"
              onPress={() => {
                setMode(mode === 'in' ? 'up' : 'in');
                setMessage(supabaseConfigError);
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 16,
    backgroundColor: C.card,
    borderRadius: 24,
    padding: 28,
    borderWidth: 2,
    borderColor: C.border,
  },
  title: { fontSize: 32, fontWeight: '800', color: C.text, textAlign: 'center' },
  sub: { fontSize: 16, color: C.muted, textAlign: 'center', marginBottom: 8 },
  message: { fontSize: 16, color: C.danger, textAlign: 'center' },
});
