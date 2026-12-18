import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type AppStateStatus,
} from 'react-native';

import {
  checkGateAnswer,
  getGateAttempts,
  getLockoutRemainingSeconds,
  isGateLocked,
  makeGateQuestion,
  markParentVerified,
  recordGateFailureInMemory,
  resetGateAttempts,
  type GateAttemptState,
} from '@/core/parentGate';
import { TextField } from './TextField';
import { C, S, T } from './theme';
import { Button, Card } from './ui';

/**
 * Veli kapısı penceresi: yetişkin işlemlerinden (veli paneli, çıkış, çocuk ekleme) önce bir çarpma sorar.
 * Yalnızca gösterileceği zaman bağlanmalı ({gate ? <ParentGate/> : null}) → her açılışta yeni soru.
 */
export function ParentGate({
  onPass,
  onCancel,
  remember = true,
}: {
  onPass: () => void;
  onCancel: () => void;
  /** false → geçiş 5 dakikalık veli onayını başlatmaz (ör. çocuk değiştirme: sonra /parent kapısız açılmasın). */
  remember?: boolean;
}) {
  const [question, setQuestion] = useState(() => makeGateQuestion(Math.random));
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);
  const [attempts, setAttempts] = useState<GateAttemptState>(() => getGateAttempts());
  const [remainingSec, setRemainingSec] = useState(() =>
    getLockoutRemainingSeconds(getGateAttempts(), Date.now()),
  );
  const passedRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>('active');

  useEffect(() => {
    const until = attempts.lockedUntil;
    if (until === null || until <= Date.now()) return;
    const timer = setInterval(() => {
      const left = getLockoutRemainingSeconds({ failures: 0, lockedUntil: until }, Date.now());
      setRemainingSec(left);
      if (left <= 0) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [attempts.lockedUntil]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (prevState === 'active' && nextState !== 'active') {
        setQuestion((prev) => makeGateQuestion(Math.random, prev));
        setInput('');
        setWrong(false);
      }
      if (nextState === 'active') {
        setRemainingSec(getLockoutRemainingSeconds(getGateAttempts(), Date.now()));
      }
    });
    return () => sub.remove();
  }, []);

  const submit = () => {
    if (passedRef.current) return;
    const trimmed = input.trim();
    if (!trimmed) return;
    const now = Date.now();
    const current = getGateAttempts();
    if (isGateLocked(current, now)) {
      setAttempts(current);
      setRemainingSec(getLockoutRemainingSeconds(current, now));
      return;
    }
    if (checkGateAnswer(question, trimmed)) {
      passedRef.current = true;
      resetGateAttempts();
      if (remember) markParentVerified(now);
      onPass();
      return;
    }
    const next = recordGateFailureInMemory(now);
    setAttempts(next);
    setRemainingSec(getLockoutRemainingSeconds(next, now));
    setQuestion((prev) => makeGateQuestion(Math.random, prev)); // tahminle geçilmesin: her yanlışta yeni soru
    setInput('');
    setWrong(next.lockedUntil === null);
  };

  const locked = remainingSec > 0;
  const canSubmit = !locked && input.trim().length > 0;

  return (
    <Modal
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={styles.card}>
              <Text style={styles.title}>Veli onayı</Text>
              <Text style={styles.lead}>Bu bölüm veliler içindir. Devam etmek için işlemin sonucunu yazın.</Text>
              <Text style={styles.question} accessibilityLabel={`${question.a} çarpı ${question.b} kaç eder?`}>
                {question.text}
              </Text>
              <TextField
                label="Sonuç"
                value={input}
                onChangeText={setInput}
                keyboardType="number-pad"
                returnKeyType="done"
                editable={!locked}
                accessibilityLabel={`${question.a} çarpı ${question.b} sonucu`}
                onSubmitEditing={submit}
              />
              {locked ? (
                <View style={styles.lockBox}>
                  <Text style={styles.wrong} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    Çok fazla yanlış deneme. Lütfen bekleyin.
                  </Text>
                  <Text style={styles.countdown}>Tekrar denemek için kalan süre: {remainingSec} sn</Text>
                </View>
              ) : wrong ? (
                <Text
                  style={styles.wrong}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  accessibilityLabel={`Sonuç doğru değil. Yeni işlem: ${question.a} çarpı ${question.b} kaç eder?`}
                >
                  Sonuç doğru değil. Yeni işlem: {question.text}
                </Text>
              ) : null}
              <View style={styles.actions}>
                <Button title="Devam et" disabled={!canSubmit} onPress={submit} />
                <Button title="Vazgeç" variant="ghost" onPress={onCancel} />
              </View>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 31, 54, 0.55)',
  },
  kav: { flex: 1 },
  scroll: { flex: 1, width: '100%' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.lg,
  },
  card: { width: '100%', maxWidth: 420, gap: S.sm },
  title: { ...T.heading },
  lead: { ...T.caption },
  question: { ...T.title, textAlign: 'center', marginVertical: S.sm },
  lockBox: { gap: S.xs, alignItems: 'center' },
  wrong: { ...T.caption, color: C.danger, fontWeight: '600', textAlign: 'center' },
  countdown: {
    ...T.caption,
    color: C.muted,
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  actions: { gap: S.xs, marginTop: S.xs },
});
