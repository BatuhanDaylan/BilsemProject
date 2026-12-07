import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { changePassword } from '@/core/passwordChange';
import { supabase } from '@/data/supabase';

import { PasswordField } from './PasswordField';
import { C, R, S, T } from './theme';
import { Button, Card } from './ui';

const GENERIC_ERROR = 'Bir sorun oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';

/** Veli paneli: mevcut şifre doğrulanır, yeni şifre kaydedilir, diğer cihazlardaki oturumlar kapanır. */
export function ChangePasswordCard({ email, disabled = false }: { email: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const close = () => {
    setOpen(false);
    setCurrent('');
    setNext('');
  };

  const save = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await changePassword(
        {
          verifyCurrent: (password) => supabase.auth.signInWithPassword({ email, password }),
          update: (password) => supabase.auth.updateUser({ password }),
          signOutOthers: () => supabase.auth.signOut({ scope: 'others' }),
        },
        current,
        next,
      );
      if (result.ok) {
        close();
        setMessage({
          text: result.othersSignedOut
            ? 'Şifreniz değiştirildi. Diğer cihazlarda yeniden giriş yapmanız gerekir.'
            : 'Şifreniz değiştirildi, ancak diğer cihazlardaki oturumlar kapatılamadı. O cihazlardan çıkış yapmanızı öneririz.',
          ok: true,
        });
      } else {
        setMessage({ text: result.message, ok: false });
      }
    } catch {
      setMessage({ text: GENERIC_ERROR, ok: false });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <Card>
      <Text style={styles.title}>Şifre</Text>
      {open ? (
        <>
          <PasswordField
            label="Mevcut şifre"
            value={current}
            onChangeText={setCurrent}
            editable={!busy}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="next"
          />
          <PasswordField
            label="Yeni şifre"
            value={next}
            onChangeText={setNext}
            editable={!busy}
            hint
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={save}
          />
        </>
      ) : null}

      {message ? (
        <View
          style={[styles.messageBox, message.ok && styles.messageBoxOk]}
          accessibilityRole={message.ok ? 'text' : 'alert'}
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.message, message.ok && styles.messageOk]}>{message.text}</Text>
        </View>
      ) : null}

      {open ? (
        <View style={styles.actions}>
          <Button title={busy ? 'Lütfen bekleyin...' : 'Şifreyi kaydet'} disabled={busy || disabled} onPress={save} />
          <Button title="Vazgeç" variant="ghost" disabled={busy} onPress={close} />
        </View>
      ) : (
        <Button
          title="Şifremi değiştir"
          variant="secondary"
          disabled={disabled}
          onPress={() => {
            setMessage(null);
            setOpen(true);
          }}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...T.heading },
  actions: { gap: S.xs },
  messageBox: {
    backgroundColor: C.dangerBg,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: S.sm,
  },
  messageBoxOk: { backgroundColor: C.successBg, borderColor: C.success },
  message: { ...T.caption, color: C.danger, fontWeight: '600', textAlign: 'center' },
  messageOk: { color: C.success },
});
