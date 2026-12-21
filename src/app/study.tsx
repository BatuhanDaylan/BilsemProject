import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CloseIcon } from '@/components/HomeIcons';
import { QuestionCard } from '@/components/QuestionCard';
import { C, R, S, SHADOW, T } from '@/components/theme';
import { Badge, LoadingState } from '@/components/ui';
import { useReduceMotion } from '@/components/useReduceMotion';
import type { Profile } from '@/core/adaptive';
import { parseStop, STOP_LENGTH, stopStars } from '@/core/adventure';
import { CATEGORY_LABELS, isCategory } from '@/core/categories';
import { nextQuestion, nextTopicQuestion, parseLevel } from '@/core/next';
import { mulberry32 } from '@/core/random';
import { isTopicVisible, TOPIC_TEST_LENGTH, testOutcome, topicExitAction } from '@/core/topicTest';
import { SKILLS } from '@/core/types';
import { useBank } from '@/state/bank';
import { useReady } from '@/state/ready';
import { useProgress, type Answer } from '@/state/progress';
import { useSession } from '@/state/session';
import { useSoundSetting } from '@/state/sound';

/**
 * İlk soru profilden üretilir; çocuk yeni seçildiyse profil yüklenene kadar bekle. Yoksa önceki çocuğun profiliyle
 * soru seçilir ve ilk cevap o profili yeni çocuğa yazar.
 */
export default function Study() {
  const { ready } = useProgress();
  const bank = useBank();
  const { topic: topicParam } = useLocalSearchParams<{ topic?: string }>();
  const topic = SKILLS.find((s) => s === topicParam);
  // Banka konusu (sözel) için yeterli soru yoksa (banka boş/yükleniyor) soru üretilemez: çökmesin, ana ekrana dön.
  if (topic && !isTopicVisible(topic, bank)) return <Redirect href="/" />;
  return ready ? (
    <StudySession />
  ) : (
    <SafeAreaView style={styles.page}>
      <LoadingState message="Sorular hazırlanıyor..." />
    </SafeAreaView>
  );
}

/** Uyarlanan çalışma: her cevaptan sonra yetenek güncellenir, sıradaki soru ona göre seçilir. */
function StudySession() {
  const {
    focus: focusParam,
    level: levelParam,
    category: categoryParam,
    topic: topicParam,
    stop: stopParam,
  } = useLocalSearchParams<{
    focus?: string;
    level?: string;
    category?: string;
    topic?: string;
    stop?: string;
  }>();
  const topic = SKILLS.find((s) => s === topicParam);
  const stop = topic ? null : parseStop(stopParam);
  const structured = Boolean(topic) || stop !== null;
  const totalSteps = topic ? TOPIC_TEST_LENGTH : stop !== null ? STOP_LENGTH : 0;
  const focus = structured ? undefined : SKILLS.find((s) => s === focusParam);
  const category = structured ? undefined : isCategory(categoryParam) ? categoryParam : undefined;
  const level = structured ? undefined : parseLevel(levelParam);
  const { child } = useSession();
  const sound = useSoundSetting(child?.id, child?.grade);
  const soundOn = sound.loaded && sound.on;
  const {
    profile,
    variants,
    topicStars,
    record,
    saveTopicOutcome,
    completeAdventureStop,
    setLastSession,
  } = useProgress();
  const [rng] = useState(() => mulberry32(Date.now() >>> 0));

  const bank = useBank();
  const ready = useReady();
  const [recent] = useState<string[]>(() => []); // yakın zamanda gösterilen banka ve hazır sorular
  const finishedRef = useRef(false);
  // Tip istatistiği bir cevap geriden gelebilir (state); pekiştirme için önemsiz.
  const next = (p: Profile, step: number) =>
    topic
      ? nextTopicQuestion(rng, bank, recent, topic, step, variants, ready)
      : nextQuestion(rng, p, bank, recent, focus, level, category, variants, ready);
  const [question, setQuestion] = useState(() => next(profile, 0));
  const [answers, setAnswers] = useState<Answer[]>([]);

  const reduceMotion = useReduceMotion();
  const [progressAnim] = useState(() => new Animated.Value(0));
  const progressRatio = structured ? Math.min(1, answers.length / totalSteps) : 0;

  useEffect(() => {
    if (!structured) return;
    if (reduceMotion) {
      progressAnim.setValue(progressRatio);
      return;
    }
    const anim = Animated.timing(progressAnim, {
      toValue: progressRatio,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [progressAnim, progressRatio, reduceMotion, structured]);

  const onDone = (correct: boolean) => {
    if (finishedRef.current) return;
    const a: Answer = {
      skill: question.skill,
      difficulty: question.difficulty,
      correct,
      variant: question.variant,
    };
    const updated = record(a, 'study');
    const nextAnswers = [...answers, a];
    if (topic && nextAnswers.length >= TOPIC_TEST_LENGTH) {
      finishedRef.current = true;
      const outcome = testOutcome(topic, nextAnswers, topicStars[topic] ?? 0);
      saveTopicOutcome(outcome);
      setLastSession({ mode: 'study', answers: nextAnswers, topic: outcome });
      router.replace('/results');
      return;
    }
    if (stop !== null && nextAnswers.length >= STOP_LENGTH) {
      finishedRef.current = true;
      const correctCount = nextAnswers.reduce((acc, item) => acc + (item.correct ? 1 : 0), 0);
      const stars = stopStars(correctCount);
      completeAdventureStop(stop, stars);
      setLastSession({ mode: 'study', answers: nextAnswers, stop: { n: stop, stars } });
      router.replace('/results');
      return;
    }
    setAnswers(nextAnswers);
    setQuestion(next(updated, nextAnswers.length));
  };

  const finish = () => {
    if (finishedRef.current) return;
    if (!answers.length) return router.back();
    finishedRef.current = true;
    setLastSession({ mode: 'study', answers });
    router.replace('/results');
  };

  // Konu testi ve durak çıkışı (✕, Android geri): her zaman onay sor (ilk soruda da), bittiyse/çıkılıyorsa karışma.
  const [confirmOpen, setConfirmOpen] = useState(false);
  const leavingRef = useRef(false);
  const leave = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const requestExit = () => {
    if (topicExitAction(finishedRef.current, leavingRef.current) === 'confirm') setConfirmOpen(true);
  };
  const confirmLeave = () => {
    finishedRef.current = true; // yıldız kaydı ve sonuç ekranı yok; verilmiş cevaplar günlükte kalır
    setConfirmOpen(false);
    leave();
  };
  const requestExitRef = useRef(requestExit);
  useEffect(() => {
    requestExitRef.current = requestExit;
  });
  useEffect(() => {
    if (!structured || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (leavingRef.current) return true; // çıkış sürüyor: ikinci geri basışı yut
      if (finishedRef.current) return false;
      requestExitRef.current();
      return true;
    });
    return () => sub.remove();
  }, [structured]);

  const focusBadge = category ? CATEGORY_LABELS[category] : focus ? 'Odak' : null;
  const structuredStep = structured ? Math.min(answers.length + 1, totalSteps) : 0;
  const structuredProgressLabel = `${structuredStep}/${totalSteps}`;
  const structuredFillWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });
  const exitDialog = topic
    ? {
        closeLabel: 'Testten çık',
        title: 'Testten çıkılsın mı?',
        message: 'Çıkarsan test yarım kalır, yıldız kazanamazsın.',
      }
    : {
        closeLabel: 'Duraktan çık',
        title: 'Duraktan çıkılsın mı?',
        message: 'Çıkarsan bu durak yarım kalır.',
      };

  return (
    <SafeAreaView style={styles.page}>
      {structured ? (
        <>
          {/* iOS kenardan kaydırma da onaysız çıkmasın (geri tuşu yukarıda yakalanıyor). */}
          <Stack.Screen options={{ gestureEnabled: false }} />
          <View style={styles.topicHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={exitDialog.closeLabel}
              onPress={requestExit}
              hitSlop={6}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
            >
              <CloseIcon size={20} />
            </Pressable>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`Soru ${structuredStep} / ${totalSteps}`}
              accessibilityValue={{ min: 0, max: totalSteps, now: answers.length }}
              style={[styles.topicTrack, styles.topicTrackFlex]}
            >
              <Animated.View style={[styles.topicFill, { width: structuredFillWidth }]} />
            </View>
            <Text style={styles.topicCount}>{structuredProgressLabel}</Text>
          </View>
          <ConfirmDialog
            visible={confirmOpen}
            icon="⚠️"
            title={exitDialog.title}
            message={exitDialog.message}
            confirmLabel="Devam et"
            cancelLabel="Çık"
            onConfirm={() => setConfirmOpen(false)}
            onCancel={confirmLeave}
          />
        </>
      ) : (
        <View style={styles.freeHeaderWrap}>
          <View style={styles.topicHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Çalışmayı bitir"
              onPress={finish}
              hitSlop={6}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
            >
              <CloseIcon size={20} />
            </Pressable>
            <Text style={styles.freeCount} accessibilityRole="header">{`${answers.length + 1}. soru`}</Text>
          </View>
          {focusBadge || level ? (
            <View style={styles.skillRow}>
              {focusBadge ? <Badge label={focusBadge} tone="accent" /> : null}
              {level ? <Badge label="Sabit seviye" tone="accent" /> : null}
            </View>
          ) : null}
        </View>
      )}

      {/* Sayaç: aynı banka sorusu üst üste gelse de kart sıfırlansın (yoksa önceki cevapta takılır). */}
      <QuestionCard
        key={`${answers.length}-${question.id}`}
        question={question}
        mode={topic ? 'reveal' : 'retry'}
        soundOn={soundOn}
        onSoundToggle={sound.setOn}
        onDone={onDone}
        optionScale={structured ? 1.15 : 1}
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
  freeHeaderWrap: { gap: S.xs },
  freeCount: { ...T.heading, fontVariant: ['tabular-nums'] },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: S.xs,
  },
  topicTrack: {
    height: 10,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: 'hidden',
  },
  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    minHeight: 48,
  },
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
  topicTrackFlex: { flex: 1 },
  topicCount: { ...T.label, fontVariant: ['tabular-nums'], minWidth: 44, textAlign: 'right' },
  topicFill: {
    height: '100%',
    borderRadius: R.pill,
    backgroundColor: C.primary,
  },
});
