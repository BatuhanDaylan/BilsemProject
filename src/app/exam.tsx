import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T, useLayout } from '@/components/theme';
import { Button, LoadingState } from '@/components/ui';
import { buildExam, questionSeconds, remainingSeconds } from '@/core/exam';
import { formatClock } from '@/core/format';
import { mulberry32 } from '@/core/random';
import { useBank } from '@/state/bank';
import { useProgress, type Answer } from '@/state/progress';
import { useSession } from '@/state/session';
import { useSoundSetting } from '@/state/sound';

/** Deneme: 49 soru, kolaydan zora, her sorunun kendi süresi, geri dönüş ve geri bildirim yok (gerçek sınav gibi). */
export default function Exam() {
  // Cevaplar seçili çocuğun profiline işlenir; yeni seçilen çocuğun profili yüklenmeden başlama (study.tsx ile aynı).
  const { ready } = useProgress();
  return ready ? (
    <ExamSession />
  ) : (
    <SafeAreaView style={styles.page}>
      <LoadingState message="Deneme hazırlanıyor..." />
    </SafeAreaView>
  );
}

function ExamSession() {
  const { child } = useSession();
  const sound = useSoundSetting(child?.id, child?.grade);
  const soundOn = sound.loaded && sound.on;
  const { record, setLastSession } = useProgress();
  const bank = useBank();
  const [questions] = useState(() => buildExam(mulberry32(Date.now() >>> 0), bank));
  const [index, setIndex] = useState(0);
  const [qStart, setQStart] = useState(() => Date.now());
  const [now, setNow] = useState(qStart);
  const left = remainingSeconds(qStart, now, questionSeconds(questions[index]));
  const answers = useRef<Answer[]>([]);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setLastSession({ mode: 'exam', answers: answers.current, timedOut: false });
    router.replace('/results');
  };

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
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);
  // Süre biten soru boş (yanlış) sayılır ve sıradakine geçilir; aynı soru iki kez kaydedilmesin.
  const answeredIndex = useRef(-1);
  const onDone = (correct: boolean) => {
    if (answeredIndex.current === index || finished.current) return;
    answeredIndex.current = index;
    const q = questions[index];
    const a = { skill: q.skill, difficulty: q.difficulty, correct, variant: q.variant };
    record(a, 'exam');
    answers.current.push(a);
    if (index + 1 >= questions.length) finish();
    else {
      setIndex(index + 1);
      setQStart(Date.now());
    }
  };

  // Saat tikinde son durumu görsün diye her render'da güncellenir (interval kapanışı eski kalır).
  useEffect(() => {
    checkTimeout.current = (nowMs: number) => {
      if (remainingSeconds(qStart, nowMs, questionSeconds(questions[index])) <= 0) onDone(false);
    };
  });

  const { width } = useLayout();
  const narrow = width < 400;
  const lowTime = left <= 10;

  return (
    <SafeAreaView style={styles.page}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: narrow ? S.sm : S.md, gap: narrow ? S.xs : S.sm },
        ]}
      >
        <Text
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          Soru {index + 1} / {questions.length}
        </Text>
        <View
          accessible
          accessibilityLabel={`Kalan süre ${formatClock(left)}`}
          accessibilityLiveRegion={lowTime ? 'polite' : 'none'}
          style={[styles.timerPill, lowTime && styles.timerPillLow]}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Circle
              cx={12}
              cy={12}
              r={9}
              stroke={lowTime ? C.danger : C.muted}
              strokeWidth={2.2}
            />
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
        <View style={styles.finishWrap}>
          <Button title="Bitir" variant="ghost" onPress={() => (answers.current.length ? finish() : router.back())} />
        </View>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Soru ${index + 1} / ${questions.length}`}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${(index / questions.length) * 100}%` }]} />
      </View>

      <QuestionCard key={questions[index].id} question={questions[index]} feedback={false} soundOn={soundOn} onSoundToggle={sound.setOn} onDone={onDone} />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.sm,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: C.border,
    paddingHorizontal: S.md,
    paddingVertical: S.xs,
    ...SHADOW.card,
  },
  title: {
    ...T.label,
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.xs,
    backgroundColor: C.surface,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: R.pill,
    paddingHorizontal: S.sm,
    paddingVertical: 4,
    flexShrink: 0,
  },
  timerPillLow: {
    backgroundColor: C.dangerBg,
    borderColor: C.danger,
  },
  timer: {
    ...T.heading,
    fontVariant: ['tabular-nums'],
  },
  timerLow: {
    color: C.danger,
  },
  finishWrap: {
    flexShrink: 0,
  },
  track: {
    height: 12,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.primary,
  },
});
