import { useEffect, useRef, useState } from 'react';

import { notify } from '@/components/dialogs';
import { authErrorMessage, CODE_LENGTH, isValidCode, normalizeCode } from '@/core/authCode';
import type { StartMode } from '@/core/intro';
import { isStrongEnough, MIN_PASSWORD_LENGTH } from '@/core/password';
import { resetPassword } from '@/core/passwordReset';
import { classifySignUpResult } from '@/core/signUpOutcome';
import { supabase, supabaseConfigError } from '@/data/supabase';
import { useSession } from '@/state/session';

/**
 * in: giriş · up: kayıt · forgot: kod iste · reset: kod + yeni şifre · confirm: kayıt onay kodu.
 * Kod e-postayla gelir (bağlantı değil): Expo Go'da ve e-postayı bilgisayarda okuyan velide de çalışır.
 */
export type AuthMode = 'in' | 'up' | 'forgot' | 'reset' | 'confirm';

const RESEND_COOLDOWN_SEC = 60;
const GENERIC_ERROR = 'Bir sorun oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.';

/**
 * Veli giriş/kayıt/OTP/şifre sıfırlama form durumu ve gönderim akışı.
 * Başarılı oturumda kök düzen ve `SessionProvider` bootstrap'i kendiliğinden yönlendirir.
 */
export function useAuthForm(initialMode: StartMode) {
  const { markSignUpIntent, clearSignUpIntent } = useSession();
  const [mode, setMode] = useState<AuthMode>(() => initialMode);
  const [email, setEmailState] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCodeState] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [resendUntil, setResendUntil] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [message, setMessage] = useState<string | null>(supabaseConfigError);
  const [isSuccess, setIsSuccess] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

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
    setAlreadyRegistered(false);
  };

  const resetMessage = () => say(supabaseConfigError);

  const goTo = (next: AuthMode, text: string | null = supabaseConfigError, success = false) => {
    setMode(next);
    setCodeState('');
    setResendUntil(0);
    setResendLeft(0);
    if (next === 'reset') setPassword(''); // "Yeni şifre" alanı eski girişle dolu gelmesin
    say(text, success);
  };

  const setEmail = (value: string) => {
    setEmailState(value);
    if (alreadyRegistered) setAlreadyRegistered(false);
  };

  const setCode = (value: string) => {
    setCodeState(normalizeCode(value).slice(0, CODE_LENGTH));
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
        clearSignUpIntent();
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error?.code === 'email_not_confirmed') {
          return goTo('confirm', 'E-posta adresiniz henüz onaylanmadı. Size gönderdiğimiz 6 haneli kodu girin.');
        }
        if (error) return fail(error);
      } else if (mode === 'up') {
        markSignUpIntent(); // yeni hesap: bekletilen çocuk onaysız kaydedilir (bilgiyi az önce bu veli girdi)
        const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
        const outcome = classifySignUpResult({ data, error });
        if (outcome.kind === 'already_registered') {
          clearSignUpIntent();
          setMessage(outcome.message);
          setIsSuccess(false);
          setAlreadyRegistered(true);
          return;
        }
        if (outcome.kind === 'error') {
          clearSignUpIntent();
          return say(outcome.message);
        }
        if (outcome.kind === 'confirm_email') {
          goTo('confirm', 'Bu adres için 6 haneli doğrulama kodu gönderdik. E-postanızı kontrol edin.', true);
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
            notify, // ekran kapanmış olsa da görünür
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
      if (mode === 'up') clearSignUpIntent();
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
      if (mode === 'up') clearSignUpIntent();
      say(GENERIC_ERROR);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const showEmail = mode === 'in' || mode === 'up' || mode === 'forgot';
  const showPassword = mode === 'in' || mode === 'up' || mode === 'reset';
  const showCode = mode === 'reset' || mode === 'confirm';
  const newPassword = mode === 'up' || mode === 'reset';

  return {
    mode,
    email,
    cleanEmail,
    password,
    code,
    busy,
    resendLeft,
    message,
    isSuccess,
    alreadyRegistered,
    showEmail,
    showPassword,
    showCode,
    newPassword,
    hasConfigError: supabaseConfigError !== null,
    setEmail,
    setPassword,
    setCode,
    goTo,
    say,
    resetMessage,
    submit,
    resend,
  };
}
