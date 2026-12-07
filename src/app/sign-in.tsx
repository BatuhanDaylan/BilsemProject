import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PasswordField } from '@/components/PasswordField';
import { TextField } from '@/components/TextField';
import { C, R, S, T, useLayout } from '@/components/theme';
import { Badge, Button, Card, ScreenTitle } from '@/components/ui';
import { authErrorMessage, CODE_LENGTH, isValidCode, normalizeCode } from '@/core/authCode';
import { suggestEmail } from '@/core/emailSuggest';
import { isStrongEnough, MIN_PASSWORD_LENGTH } from '@/core/password';
import { resetPassword } from '@/core/passwordReset';
import { supabase, supabaseConfigError } from '@/data/supabase';

/**
 * in: giriş · up: kayıt · forgot: kod iste · reset: kod + yeni şifre · confirm: kayıt onay kodu.
 * Kod e-postayla gelir (bağlantı değil): Expo Go'da ve e-postayı bilgisayarda okuyan velide de çalışır.
 */
type Mode = 'in' | 'up' | 'forgot' | 'reset' | 'confirm';

const BADGE: Record<Mode, string> = {
  in: 'Veli girişi',
  up: 'Yeni veli hesabı',
  forgot: 'Şifremi unuttum',
  reset: 'Yeni şifre',
  confirm: 'E-posta onayı',
};
const ACTION: Record<Mode, string> = {
  in: 'Giriş yap',
  up: 'Hesap oluştur',
  forgot: 'Kod gönder',
  reset: 'Şifreyi değiştir',
  confirm: 'Onayla',
};

const RESEND_COOLDOWN_SEC = 60;
const GENERIC_ERROR = 'Bir sorun oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';

function showNotice(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

/** Veli girişi/kaydı/şifre sıfırlama. Başarılı oturumda kök düzen kendiliğinden yönlendirir. */
export default function SignIn() {
  const { landscape, width } = useLayout();
  const narrow = width < 420;
  const tiny = width < 380;
  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [resendUntil, setResendUntil] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [message, setMessage] = useState<string | null>(supabaseConfigError);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!resendUntil) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000));
      setResendLeft(left);
      if (left === 0) {
        setResendUntil(0);
        clearInterval(id);
      }
    }, 500);
    return () => clearInterval(id);
  }, [resendUntil]);

  const startResendCooldown = () => {
    setResendUntil(Date.now() + RESEND_COOLDOWN_SEC * 1000);
    setResendLeft(RESEND_COOLDOWN_SEC);
  };

  const say = (text: string | null, success = false) => {
    setMessage(text);
    setIsSuccess(success);
  };
  const goTo = (next: Mode, text: string | null = supabaseConfigError, success = false) => {
    setMode(next);
    setCode('');
    setResendUntil(0);
    setResendLeft(0);
    if (next === 'reset') setPassword(''); // "Yeni şifre" alanı eski girişle dolu gelmesin
    say(text, success);
  };
  const fail = (error: { code?: string; message: string }) => say(authErrorMessage(error.code, error.message));
  const cleanEmail = email.trim();

  const sendResetCode = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    if (error) return fail(error);
    goTo('reset', `${cleanEmail} adresine 6 haneli bir kod gönderdik. Kodu ve yeni şifrenizi girin.`, true);
    startResendCooldown();
  };

  const resendSignupCode = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email: cleanEmail });
    if (error) return fail(error);
    startResendCooldown();
    say('Yeni kod gönderildi. E-postanızı kontrol edin.', true);
  };

  const submit = async () => {
    if (busy || busyRef.current) return;
    if (mode !== 'confirm' && mode !== 'reset' && !cleanEmail) return say('E-posta adresinizi girin.');
    // Girişte eski (6-7 karakterli) şifreler de geçerli; 8 kuralı yalnızca yeni şifrede.
    if (mode === 'in' && !password) return say('Şifrenizi girin.');
    if (mode === 'up' && !isStrongEnough(password)) {
      return say(`Şifreniz en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`);
    }
    if ((mode === 'reset' || mode === 'confirm') && !isValidCode(code)) {
      return say(`E-postanıza gelen ${CODE_LENGTH} haneli kodu girin.`);
    }
    busyRef.current = true;
    setBusy(true);
    say(null);
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error?.code === 'email_not_confirmed') {
          return goTo('confirm', 'E-posta adresiniz henüz onaylanmadı. Size gönderdiğimiz 6 haneli kodu girin.');
        }
        if (error) return fail(error);
      } else if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
        if (error) return fail(error);
        if (!data.session) {
          goTo(
            'confirm',
            'Bu adres için kod gönderdik. Zaten hesabınız varsa giriş yapın ya da şifrenizi sıfırlayın.',
            true,
          );
          startResendCooldown();
        }
      } else if (mode === 'forgot') {
        await sendResetCode();
      } else if (mode === 'reset') {
        const inlineError = await resetPassword(
          {
            verify: (e, token) => supabase.auth.verifyOtp({ email: e, token, type: 'recovery' }),
            updatePassword: (p) => supabase.auth.updateUser({ password: p }),
            signOut: () => supabase.auth.signOut({ scope: 'local' }),
            notify: showNotice, // ekran kapanmış olsa da görünür
          },
          cleanEmail,
          code,
          password,
        );
        if (inlineError) say(inlineError);
      } else {
        const { error } = await supabase.auth.verifyOtp({ email: cleanEmail, token: code, type: 'email' });
        if (error) return fail(error);
      }
    } catch {
      say(GENERIC_ERROR);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || busyRef.current || resendLeft > 0) return;
    busyRef.current = true;
    setBusy(true);
    say(null);
    try {
      await (mode === 'reset' ? sendResetCode() : resendSignupCode());
    } catch {
      say(GENERIC_ERROR);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const lead: Record<Mode, string> = {
    in: 'Kayıtlı e-posta adresinizle devam edin.',
    up: 'Birkaç saniyede ücretsiz veli hesabı oluşturun.',
    forgot: 'E-posta adresinizi yazın; size 6 haneli bir kod gönderelim.',
    reset: `${cleanEmail} adresine gelen kodu ve yeni şifrenizi girin.`,
    confirm: `${cleanEmail} adresine gelen kodu girin.`,
  };
  const showEmail = mode === 'in' || mode === 'up' || mode === 'forgot';
  const showPassword = mode === 'in' || mode === 'up' || mode === 'reset';
  const showCode = mode === 'reset' || mode === 'confirm';
  const newPassword = mode === 'up' || mode === 'reset';
  // Öneri yazarken değil, kutudan çıkınca gösterilir ("gmail.co" yazılırken çıkmasın).
  const emailSuggestion = showEmail && !emailFocused ? suggestEmail(email) : null;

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
              <Badge label={BADGE[mode]} tone="primary" />
              <Text style={styles.cardLead}>{lead[mode]}</Text>
            </View>

            {showEmail ? (
              <TextField
                label="E-posta"
                value={email}
                onChangeText={setEmail}
                editable={!busy}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                returnKeyType={mode === 'forgot' ? 'done' : 'next'}
                placeholder="ornek@eposta.com"
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                onSubmitEditing={mode === 'forgot' ? submit : undefined}
              />
            ) : null}
            {emailSuggestion ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${emailSuggestion} mu demek istediniz? Düzeltmek için dokunun.`}
                onPress={() => setEmail(emailSuggestion)}
                style={({ pressed }) => [styles.suggest, pressed && styles.suggestPressed]}
              >
                <Text style={styles.suggestText}>
                  <Text style={styles.suggestEmail}>{emailSuggestion}</Text> mu demek istediniz?
                </Text>
              </Pressable>
            ) : null}
            {showCode ? (
              <TextField
                label={`${CODE_LENGTH} haneli kod`}
                value={code}
                onChangeText={(t) => setCode(normalizeCode(t).slice(0, CODE_LENGTH))}
                editable={!busy}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                returnKeyType={mode === 'confirm' ? 'done' : 'next'}
                placeholder="123456"
                onSubmitEditing={mode === 'confirm' ? submit : undefined}
              />
            ) : null}
            {showPassword ? (
              <PasswordField
                label={mode === 'reset' ? 'Yeni şifre' : 'Şifre'}
                value={password}
                onChangeText={setPassword}
                editable={!busy}
                hint={newPassword}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                textContentType={mode === 'in' ? 'password' : 'newPassword'}
                returnKeyType="done"
                onSubmitEditing={submit}
              />
            ) : null}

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
              <Button title={busy ? 'Lütfen bekleyin...' : ACTION[mode]} disabled={busy} onPress={busy ? () => {} : submit} />
              {mode === 'in' ? (
                <>
                  <Button title="Hesabınız yok mu? Kayıt olun" variant="ghost" disabled={busy} onPress={() => goTo('up')} />
                  <Button title="Şifremi unuttum" variant="ghost" disabled={busy} onPress={() => goTo('forgot')} />
                </>
              ) : mode === 'up' ? (
                <Button title="Hesabınız var mı? Giriş yapın" variant="ghost" disabled={busy} onPress={() => goTo('in')} />
              ) : (
                <>
                  {showCode ? (
                    <Button
                      title={resendLeft > 0 ? `Kodu tekrar gönder (${resendLeft} sn)` : 'Kodu tekrar gönder'}
                      variant="ghost"
                      disabled={busy || resendLeft > 0}
                      onPress={resend}
                    />
                  ) : null}
                  {mode === 'confirm' ? (
                    <Button title="Şifremi unuttum" variant="ghost" disabled={busy} onPress={() => goTo('forgot')} />
                  ) : null}
                  <Button title="Girişe dön" variant="ghost" disabled={busy} onPress={() => goTo('in')} />
                </>
              )}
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
  suggest: {
    alignSelf: 'flex-start',
    marginTop: -S.xs,
    paddingVertical: S.xs,
    paddingHorizontal: S.sm,
    borderRadius: R.sm,
    backgroundColor: C.warmSoft,
  },
  suggestPressed: {
    opacity: 0.8,
  },
  suggestText: {
    ...T.caption,
    color: C.text,
  },
  suggestEmail: {
    fontWeight: '700',
    color: C.primary,
    textDecorationLine: 'underline',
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
