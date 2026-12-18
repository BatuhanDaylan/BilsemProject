import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CloseIcon } from '@/components/HomeIcons';
import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T } from '@/components/theme';
import { LoadingState } from '@/components/ui';
import {
  buildExam,
  examOutcome,
  examSeed,
  parseDeneme,
  questionSeconds,
  remainingSeconds,
  type ExamItem,
} from '@/core/exam';
import { formatClock } from '@/core/format';
import { mulberry32 } from '@/core/random';
import { topicExitAction } from '@/core/topicTest';
import { useProgress, type Answer } from '@/state/progress';
import { useSession } from '@/state/session';
import { useSoundSetting } from '@/state/sound';

/**
 * Numaralı deneme (Plus tarzı): 20 soru, kolaydan zora, her sorunun kendi süresi; şık seçilir, "İlerle" ile onaylanır.
 * Geri dönüş ve doğru/yanlış yok. Süre dolunca seçili şık sayılır, seçim yoksa soru boş geçer.
 */
export default function Exam() {
  const { n } = useLocalSearchParams<{ n?: string }>();
  const deneme = parseDeneme(n);
  // Cevaplar seçili çocuğun profiline işlenir; yeni seçilen çocuğun profili yüklenmeden başlama (study.tsx ile aynı).
  const { ready } = useProgress();
  if (deneme === null) return <Redirect href="/" />;
  return ready ? (
    <ExamSession deneme={deneme} />
  ) : (
    <SafeAreaView style={styles.page}>
      <LoadingState message="Deneme hazırlanıyor..." />
    </SafeAreaView>
  );
}

function ExamSession({ deneme }: { deneme: number }) {
  const { child } = useSession();
  const sound = useSoundSetting(child?.id, child?.grade);
  const soundOn = sound.loaded && sound.on;
  const { record, setLastSession, examBest, saveExamOutcome } = useProgress();
  // Banka kullanılmaz: geç yüklenir ve değişir, aynı deneme numarası farklı sorular verirdi (rekor anlamsızlaşır).
  const [questions] = useState(() => buildExam(mulberry32(examSeed(deneme))));
  const [index, setIndex] = useState(0);
  const [qStart, setQStart] = useState(() => Date.now());
  const [now, setNow] = useState(qStart);
  const left = remainingSeconds(qStart, now, questionSeconds(questions[index]));
  const answers = useRef<Answer[]>([]);
  const items = useRef<ExamItem[]>([]);
  const picked = useRef<number | null>(null);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    // İlk tamamlamada önceki rekor yok (-1): 0 doğruyla bitse de "çözüldü" kaydı düşer.
    const outcome = examOutcome(deneme, items.current, examBest[deneme] ?? -1);
    saveExamOutcome(outcome);
    setLastSession({ mode: 'exam', answers: answers.current, timedOut: false, exam: outcome });
    router.replace('/results');
  };

  // Çıkış: ✕ ve Android geri onay sorar; çift basış giriş sayfasını da kapatmasın (konu testiyle aynı kural).
  const [confirmOpen, setConfirmOpen] = useState(false);
  const leaving = useRef(false);
  const requestExit = () => {
    if (topicExitAction(finished.current, leaving.current) === 'confirm') setConfirmOpen(true);
  };
  const confirmLeave = () => {
    if (leaving.current || finished.current) return;
    leaving.current = true;
    finished.current = true;
    setConfirmOpen(false);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const requestExitRef = useRef(requestExit);
  useEffect(() => {
    requestExitRef.current = requestExit;
  });
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!leaving.current && !finished.current) requestExitRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const checkTimeout = useRef<(nowMs: number) => void>(() => {});
  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      checkTimeout.current(t);
    };
    const t = setInterval(tick, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(t);
      sub?.remove();
    };
  }, []);

  // Soru başına bir kayıt: "İlerle" ile süre dolması aynı anda gelse de ikinci çağrı yok sayılır.
  const answeredIndex = useRef(-1);
  const onDone = (choice: number | null) => {
    if (answeredIndex.current === index || finished.current) return;
    answeredIndex.current = index;
    const q = questions[index];
    const correct = choice === q.answerIndex;
    const a = { skill: q.skill, difficulty: q.difficulty, correct, variant: q.variant };
    record(a, 'exam');
    answers.current.push(a);
    items.current.push({ question: q, choice });
    picked.current = null;
    if (index + 1 >= questions.length) finish();
    else {
      setIndex(index + 1);
      setQStart(Date.now());
    }
  };

  // Saat tikinde son durumu görsün diye her render'da güncellenir (interval kapanışı eski kalır).
  useEffect(() => {
    checkTimeout.current = (nowMs: number) => {
      // Çıkış penceresi açıkken soru arkada geçmesin/bitmesin; pencere kapanınca sıradaki tikte işlenir.
      if (confirmOpen) return;
      if (remainingSeconds(qStart, nowMs, questionSeconds(questions[index])) <= 0) onDone(picked.current);
    };
  });

  const lowTime = left <= 10;
  const step = index + 1;

  return (
    <SafeAreaView style={styles.page}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Denemeden çık"
          onPress={requestExit}
          hitSlop={6}
          style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
        >
          <CloseIcon size={20} />
        </Pressable>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Soru ${step} / ${questions.length}`}
          accessibilityValue={{ min: 0, max: questions.length, now: index }}
          style={styles.track}
        >
          <View style={[styles.fill, { width: `${(index / questions.length) * 100}%` }]} />
        </View>
        <Text style={styles.count}>{`${step}/${questions.length}`}</Text>
        <View
          accessible
          accessibilityLabel={`Kalan süre ${formatClock(left)}`}
          accessibilityLiveRegion={lowTime ? 'polite' : 'none'}
          style={[styles.timerPill, lowTime && styles.timerPillLow]}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={12} r={9} stroke={lowTime ? C.danger : C.muted} strokeWidth={2.2} />
            <Polyline
              points="12,7 12,12 15.5,14"
              stroke={lowTime ? C.danger : C.muted}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text style={[styles.timer, lowTime && styles.timerLow]}>{formatClock(left)}</Text>
        </View>
      </View>

      <QuestionCard
        key={questions[index].id}
        question={questions[index]}
        mode="pick"
        soundOn={soundOn}
        onSoundToggle={sound.setOn}
        onPick={(i) => {
          picked.current = i;
        }}
        onDone={(_, choice) => onDone(choice ?? null)}
        optionScale={1.15}
      />

      <ConfirmDialog
        visible={confirmOpen}
        icon="⚠️"
        title="Denemeden çıkılsın mı?"
        message="Çıkarsan bu denemenin sonucu kaydedilmez."
        confirmLabel="Devam et"
        cancelLabel="Çık"
        onConfirm={() => setConfirmOpen(false)}
        onCancel={confirmLeave}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: S.md,
    paddingTop: S.sm,
    paddingBottom: S.sm,
    gap: S.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 48 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW.card,
  },
  closeBtnPressed: { backgroundColor: C.surface, transform: [{ scale: 0.95 }] },
  track: {
    flex: 1,
    height: 10,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: R.pill, backgroundColor: C.primary },
  count: { ...T.label, fontVariant: ['tabular-nums'] },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.surface,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: R.pill,
    paddingHorizontal: S.sm,
    paddingVertical: 4,
  },
  timerPillLow: { backgroundColor: C.dangerBg, borderColor: C.danger },
  timer: { ...T.label, fontVariant: ['tabular-nums'] },
  timerLow: { color: C.danger },
});
